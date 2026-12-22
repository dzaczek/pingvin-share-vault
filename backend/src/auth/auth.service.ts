import {
  BadRequestException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma, User } from "@prisma/client";
import * as argon from "argon2";
import { Request, Response } from "express";
import * as moment from "moment";
import { I18nService } from "nestjs-i18n";
import { AuditLogService } from "src/auditLog/auditLog.service";
import { ConfigService } from "src/config/config.service";
import { EmailService } from "src/email/email.service";
import { duplicatedField } from "src/prisma/prismaError";
import { PrismaService } from "src/prisma/prisma.service";
import { OAuthService } from "../oauth/oauth.service";
import { GenericOidcProvider } from "../oauth/provider/genericOidc.provider";
import { UserSevice } from "../user/user.service";
import { AuthRegisterDTO } from "./dto/authRegister.dto";
import { AuthSignInDTO } from "./dto/authSignIn.dto";
import { LdapService } from "./ldap.service";

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
    private emailService: EmailService,
    private ldapService: LdapService,
    private userService: UserSevice,
    @Inject(forwardRef(() => OAuthService)) private oAuthService: OAuthService,
    private readonly i18n: I18nService,
    private auditLog: AuditLogService,
  ) {}
  private readonly logger = new Logger(AuthService.name);
  // Checked when there is no password to check, so that the time an answer
  // takes does not tell which accounts exist.
  private readonly decoyHash = argon.hash(crypto.randomUUID());

  async signUp(
    dto: AuthRegisterDTO,
    ip: string,
    isAdmin?: boolean,
    skipVerification?: boolean,
    // set when a sign in provider vouches for the address
    emailConfirmedByProvider?: boolean,
  ) {
    const enableEmailVerification = this.config.get(
      "security.enableEmailVerification",
    );
    const email = dto.email.toLowerCase().trim();

    if (
      typeof dto.password === "string" &&
      !(await this.userService.enforcePasswordPolicy(dto.password))
    ) {
      throw new BadRequestException(this.i18n.t("auth.passwordPolicyNotMet"));
    }

    const hash = dto.password ? await argon.hash(dto.password) : null;
    try {
      return await this.prisma.$transaction(async (tx) => {
        // counted inside the transaction, otherwise two sign ups on a fresh
        // install can both see zero users and both become admin
        const isFirstUser = (await tx.user.count()) == 0;
        const needsVerification =
          !isFirstUser && !skipVerification && enableEmailVerification;

        const user = await tx.user.create({
          data: {
            displayName: dto.displayName?.trim() || null,
            email,
            username: dto.username,
            password: hash,
            isAdmin: isAdmin ?? isFirstUser,
            isActivated: !needsVerification,
            activationToken: needsVerification ? crypto.randomUUID() : null,
            activationTokenExpiresAt: needsVerification
              ? moment().add(1, "day").toDate()
              : null,
            // nobody checked the address unless a provider vouches for it,
            // a verification mail confirms it later
            confirmedEmail: emailConfirmedByProvider ? email : null,
          },
        });

        if (user.activationToken) {
          await this.emailService.sendVerificationEmail(
            user.email,
            user.activationToken,
            user.displayName || user.username,
          );
          return { verificationRequired: true };
        }

        const { refreshToken, refreshTokenId } = await this.createRefreshToken(
          user.id,
          undefined,
          tx,
        );
        const accessToken = await this.createAccessToken(user, refreshTokenId);

        this.logger.log(`User ${user.email} signed up from IP ${ip}`);
        return { accessToken, refreshToken, user };
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code == "P2002") {
          const duplicatedFieldName = duplicatedField(e);
          throw new BadRequestException(
            this.i18n.t("auth.userAlreadyExists", {
              args: { field: duplicatedFieldName },
            }),
          );
        }
      }
      throw e;
    }
  }

  async signIn(dto: AuthSignInDTO, ip: string) {
    if (!dto.email && !dto.username) {
      throw new BadRequestException(
        this.i18n.t("auth.emailOrUsernameRequired"),
      );
    }

    if (!this.config.get("oauth.disablePassword")) {
      const email = dto.email?.toLowerCase().trim();
      const user = await this.prisma.user.findFirst({
        where: {
          OR: [{ email }, { username: dto.username }],
        },
      });

      const matches = await argon.verify(
        user?.password ?? (await this.decoyHash),
        dto.password,
      );
      if (user?.password && matches) {
        if (!user.isActivated) {
          this.auditLog.log("AUTH_LOGIN_FAILED", {
            userId: user.id,
            userEmail: user.email,
            metadata: { method: "password", reason: "account_not_activated" },
          });
          throw new UnauthorizedException(
            this.i18n.t("auth.accountNotActivated"),
          );
        }
        this.logger.log(
          `Successful password login for user ${user.email} from IP ${ip}`,
        );
        const result = await this.generateToken(user);
        this.auditLogin(user, result, "password");
        return result;
      }
    }

    if (this.config.get("ldap.enabled")) {
      /*
       * E-mail-like user credentials are passed as the email property
       * instead of the username. Since the username format does not matter
       * when searching for users in LDAP, we simply use the username
       * in whatever format it is provided.
       */
      const ldapUsername = dto.username || dto.email;
      this.logger.debug(`Trying LDAP login for user ${ldapUsername}`);
      const ldapUser = await this.ldapService.authenticateUser(
        ldapUsername,
        dto.password,
      );
      if (ldapUser) {
        const user = await this.userService.findOrCreateFromLDAP(dto, ldapUser);
        this.logger.log(
          `Successful LDAP login for user ${ldapUsername} (${user.id}) from IP ${ip}`,
        );
        const result = await this.generateToken(user);
        this.auditLogin(user, result, "ldap");
        return result;
      }
    }

    this.logger.log(
      `Failed login attempt for user ${dto.email || dto.username} from IP ${ip}`,
    );
    this.auditLog.log("AUTH_LOGIN_FAILED", {
      userEmail: dto.email || dto.username,
      metadata: { reason: "wrong_credentials" },
    });
    throw new UnauthorizedException(this.i18n.t("auth.wrongCredentials"));
  }

  // With TOTP on, the password step only hands out a login token, the login
  // itself is logged once the code checks out.
  // Kept apart from generateToken on purpose. CodeQL takes whatever a call
  // that mentions a password returns for a password, and a method name passed
  // along with the tokens was enough to send it after the session cookies.
  auditLogin(
    user: User,
    result: { loginToken?: string },
    method: string,
    provider?: string,
  ) {
    this.auditLog.log(
      "loginToken" in result
        ? "AUTH_LOGIN_TOTP_REQUIRED"
        : "AUTH_LOGIN_SUCCESS",
      {
        userId: user.id,
        userEmail: user.email,
        metadata: { method, provider },
      },
    );
  }

  async generateToken(user: User, oauth?: { idToken?: string }) {
    // Check if the user has TOTP enabled
    if (user.totpVerified && !(oauth && this.config.get("oauth.ignoreTotp"))) {
      const loginToken = await this.createLoginToken(user.id);

      return { loginToken };
    }

    const { refreshToken, refreshTokenId } = await this.createRefreshToken(
      user.id,
      oauth?.idToken,
    );
    const accessToken = await this.createAccessToken(user, refreshTokenId);

    return { accessToken, refreshToken };
  }

  async requestResetPassword(emailInput: string) {
    if (this.config.get("oauth.disablePassword"))
      throw new ForbiddenException(this.i18n.t("auth.passwordSignInDisabled"));

    const email = emailInput.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { resetPasswordToken: true },
    });

    // an address that is not confirmed yet may not be the user's, a reset
    // mailed there would hand the account to whoever typed it in
    if (
      !user ||
      (this.config.get("security.enableEmailVerification") &&
        user.activationToken)
    )
      return;

    if (user.ldapDN) {
      this.logger.log(
        `Failed password reset request for user ${email} because it is an LDAP user`,
      );
      throw new BadRequestException(
        this.i18n.t("auth.ldapResetPasswordNotAllowed"),
      );
    }

    const { token } = await this.prisma.$transaction(async (tx) => {
      // Delete old reset password token
      if (user.resetPasswordToken) {
        await tx.resetPasswordToken.delete({
          where: { token: user.resetPasswordToken.token },
        });
      }

      return await tx.resetPasswordToken.create({
        data: {
          expiresAt: moment().add(1, "hour").toDate(),
          user: { connect: { id: user.id } },
        },
      });
    });

    // sent after the commit, so a slow mail server does not hold the
    // transaction open
    await this.emailService.sendResetPasswordEmail(
      user.email,
      token,
      user.displayName || user.username,
    );
  }

  async resetPassword(token: string, newPassword: string) {
    if (this.config.get("oauth.disablePassword"))
      throw new ForbiddenException(this.i18n.t("auth.passwordSignInDisabled"));

    if (
      typeof newPassword === "string" &&
      !(await this.userService.enforcePasswordPolicy(newPassword))
    ) {
      throw new BadRequestException(this.i18n.t("auth.passwordPolicyNotMet"));
    }

    const user = await this.prisma.user.findFirst({
      where: { resetPasswordToken: { token, expiresAt: { gt: new Date() } } },
    });

    if (!user)
      throw new BadRequestException(this.i18n.t("auth.tokenInvalidOrExpired"));

    const newPasswordHash = await argon.hash(newPassword);

    // whoever knew the old password is signed out with it
    await this.prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    await this.prisma.resetPasswordToken.delete({
      where: { token },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: newPasswordHash },
    });
  }

  async verifyAccount(token: string) {
    const user = await this.prisma.user.findUnique({
      where: { activationToken: token },
    });

    if (
      !user ||
      (user.activationTokenExpiresAt &&
        user.activationTokenExpiresAt < new Date())
    ) {
      throw new BadRequestException(this.i18n.t("auth.tokenInvalidOrExpired"));
    }

    // the token is replaced whenever the address changes, so matching on it
    // confirms the address it was mailed to and no other
    const { count } = await this.prisma.user.updateMany({
      where: { id: user.id, activationToken: token, email: user.email },
      data: {
        isActivated: true,
        activationToken: null,
        activationTokenExpiresAt: null,
        confirmedEmail: user.email,
      },
    });
    if (count === 0)
      throw new BadRequestException(this.i18n.t("auth.tokenInvalidOrExpired"));
  }

  async resendVerification(emailInput: string) {
    const email = emailInput.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) return;

    // an activated account with a token is confirming a changed address, one
    // without a confirmed address (made while verification was off) may ask
    // to confirm the one it has
    if (
      user.isActivated &&
      !user.activationToken &&
      user.confirmedEmail === user.email
    ) {
      throw new BadRequestException(this.i18n.t("auth.userAlreadyActivated"));
    }

    const activationToken = crypto.randomUUID();
    const activationTokenExpiresAt = moment().add(1, "day").toDate();

    await this.prisma.$transaction(async (tx) => {
      // only while the address is still the one the token is mailed to, an
      // address change in between would otherwise get confirmed by a token
      // that went to the old one
      const { count } = await tx.user.updateMany({
        where: { id: user.id, email: user.email },
        data: {
          activationToken,
          activationTokenExpiresAt,
        },
      });
      if (count === 0) return;

      await this.emailService.sendVerificationEmail(
        user.email,
        activationToken,
        user.displayName || user.username,
      );
    });
  }

  async updatePassword(user: User, newPassword: string, oldPassword?: string) {
    // like a reset, so an account the identity provider governs cannot pick
    // up a local password the provider knows nothing about
    if (this.config.get("oauth.disablePassword"))
      throw new ForbiddenException(this.i18n.t("auth.passwordSignInDisabled"));

    const isPasswordValid =
      !user.password || (await argon.verify(user.password, oldPassword));

    if (!isPasswordValid)
      throw new ForbiddenException(this.i18n.t("auth.invalidPassword"));

    if (
      typeof newPassword === "string" &&
      !(await this.userService.enforcePasswordPolicy(newPassword))
    ) {
      throw new BadRequestException(this.i18n.t("auth.passwordPolicyNotMet"));
    }

    const hash = await argon.hash(newPassword);

    await this.prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hash },
    });
  }

  async createAccessToken(user: User, refreshTokenId: string) {
    return this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        isAdmin: user.isAdmin,
        refreshTokenId,
      },
      {
        expiresIn: "15min",
        secret: this.config.get("internal.jwtSecret"),
      },
    );
  }

  async signOut(accessToken: string) {
    const { refreshTokenId } =
      (this.jwtService.decode(accessToken) as {
        refreshTokenId: string;
      }) || {};

    if (refreshTokenId) {
      const oauthIDToken = await this.prisma.refreshToken
        .findFirst({
          select: { oauthIDToken: true },
          where: { id: refreshTokenId },
        })
        .then((refreshToken) => refreshToken?.oauthIDToken)
        .catch((e) => {
          // Ignore error if refresh token doesn't exist
          if (e.code != "P2025") throw e;
        });
      await this.prisma.refreshToken
        .delete({ where: { id: refreshTokenId } })
        .catch((e) => {
          // Ignore error if refresh token doesn't exist
          if (e.code != "P2025") throw e;
        });

      if (typeof oauthIDToken === "string") {
        const [providerName, idTokenHint] = oauthIDToken.split(":");
        const provider = this.oAuthService.availableProviders()[providerName];
        let signOutFromProviderSupportedAndActivated = false;
        try {
          signOutFromProviderSupportedAndActivated = this.config.get(
            `oauth.${providerName}-signOut`,
          );
        } catch {
          // Ignore error if the provider is not supported or if the provider sign out is not activated
        }
        if (
          provider instanceof GenericOidcProvider &&
          signOutFromProviderSupportedAndActivated
        ) {
          const configuration = await provider.getConfiguration();
          if (URL.canParse(configuration.end_session_endpoint)) {
            const redirectURI = new URL(configuration.end_session_endpoint);
            redirectURI.searchParams.append(
              "post_logout_redirect_uri",
              this.config.get("general.appUrl"),
            );
            redirectURI.searchParams.append("id_token_hint", idTokenHint);
            redirectURI.searchParams.append(
              "client_id",
              this.config.get(`oauth.${providerName}-clientId`),
            );
            return redirectURI.toString();
          }
        }
      }
    }
  }

  async refreshAccessToken(refreshToken: string) {
    const refreshTokenMetaData = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!refreshTokenMetaData || refreshTokenMetaData.expiresAt < new Date())
      throw new UnauthorizedException();

    return this.createAccessToken(
      refreshTokenMetaData.user,
      refreshTokenMetaData.id,
    );
  }

  async createRefreshToken(
    userId: string,
    idToken?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx || this.prisma;
    const sessionDuration = this.config.get("security.sessionDuration");
    const { id, token } = await prisma.refreshToken.create({
      data: {
        userId,
        expiresAt: moment()
          .add(sessionDuration.value, sessionDuration.unit)
          .toDate(),
        oauthIDToken: idToken,
      },
    });

    return { refreshTokenId: id, refreshToken: token };
  }

  async createLoginToken(userId: string) {
    // Starting a new sign in supersedes any earlier one the same account left
    // unfinished, so those tokens stop working here rather than lingering for
    // the rest of their five minutes. It matters because this token travels in
    // the url, /auth/totp/<token>, which puts it in browser history, referer
    // headers and every access log along the way. Someone mistyping their
    // code three times used to leave three of them usable.
    //
    // Marked used rather than deleted: that is the state the totp check
    // already rejects, and the hourly cleanup removes them once they expire.
    await this.prisma.loginToken.updateMany({
      where: { userId, used: false },
      data: { used: true },
    });

    const loginToken = (
      await this.prisma.loginToken.create({
        data: { userId, expiresAt: moment().add(5, "minutes").toDate() },
      })
    ).token;

    return loginToken;
  }

  addTokensToResponse(
    response: Response,
    refreshToken?: string,
    accessToken?: string,
  ) {
    const isSecure = this.config.get("security.secureCookies");
    if (accessToken)
      response.cookie("access_token", accessToken, {
        sameSite: "lax",
        secure: isSecure,
        maxAge: 1000 * 60 * 60 * 24 * 30 * 3, // 3 months
      });
    if (refreshToken) {
      const now = moment();
      const sessionDuration = this.config.get("security.sessionDuration");
      const maxAge = moment(now)
        .add(sessionDuration.value, sessionDuration.unit)
        .diff(now);
      response.cookie("refresh_token", refreshToken, {
        path: "/api/auth/token",
        httpOnly: true,
        sameSite: "strict",
        secure: isSecure,
        maxAge,
      });
    }
  }

  /**
   * Returns the user id if the user is logged in, null otherwise
   */
  async getIdOfCurrentUser(request: Request): Promise<string | null> {
    if (!request.cookies.access_token) return null;
    try {
      const payload = await this.jwtService.verifyAsync(
        request.cookies.access_token,
        {
          secret: this.config.get("internal.jwtSecret"),
        },
      );
      // same rule as the jwt strategy, the session has to still exist
      if (!payload.refreshTokenId) return null;
      const session = await this.prisma.refreshToken.findFirst({
        where: {
          id: payload.refreshTokenId,
          userId: payload.sub,
          expiresAt: { gt: new Date() },
        },
      });
      return session ? payload.sub : null;
    } catch {
      return null;
    }
  }

  async verifyPassword(user: User, password: string) {
    if (!user.password && this.config.get("ldap.enabled")) {
      return !!(await this.ldapService.authenticateUser(
        user.username,
        password,
      ));
    }

    return argon.verify(user.password, password);
  }
}
