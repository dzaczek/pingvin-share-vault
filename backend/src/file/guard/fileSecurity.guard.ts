import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { Request } from "express";
import * as moment from "moment";
import { I18nService } from "nestjs-i18n";
import { PrismaService } from "src/prisma/prisma.service";
import { ShareSecurityGuard } from "src/share/guard/shareSecurity.guard";
import { ShareService } from "src/share/share.service";
import { ConfigService } from "src/config/config.service";
import { isValidShareId } from "src/share/guard/shareIdValidation.guard";

@Injectable()
export class FileSecurityGuard extends ShareSecurityGuard {
  constructor(
    private _shareService: ShareService,
    private _prisma: PrismaService,
    private _config: ConfigService,
    private readonly _i18n: I18nService,
  ) {
    super(_shareService, _prisma, _config, _i18n);
  }

  async canActivate(context: ExecutionContext) {
    const request: Request = context.switchToHttp().getRequest();

    const shareId = Object.prototype.hasOwnProperty.call(
      request.params,
      "shareId",
    )
      ? request.params.shareId
      : request.params.id;

    if (!isValidShareId(shareId)) {
      throw new BadRequestException(this._i18n.t("file.invalidIdFormat"));
    }

    const shareToken = request.cookies[`share_${shareId}_token`];

    const share = await this._prisma.share.findUnique({
      where: { id: shareId },
      include: {
        security: true,
        reverseShare: true,
        userRecipients: { select: { userId: true } },
        recipients: { select: { email: true } },
      },
    });

    if (
      share?.encrypted &&
      (!share.uploadLocked ||
        share.scanStatus !== "CLEAN" ||
        !request.params.fileId ||
        (request.query?.download !== undefined &&
          request.query.download !== "true"))
    )
      throw new NotFoundException();
    if (!share || share.removedReason)
      throw new NotFoundException(this._i18n.t("file.notFound"));

    // Blocked shares keep their files for investigation but are admin only,
    // whether the caller has a share token or not.
    if (share.blockedAt) {
      const user = await this.authenticateUser(context);
      if (user?.isAdmin) return true;
      throw new NotFoundException(this._i18n.t("file.notFound"));
    }

    // If there is no share token the user requests a file directly
    if (!shareToken) {
      // If admin access is enabled and user is admin, allow access.
      // Uses authenticateUser (JwtGuard, never throws) instead of
      // super.canActivate (ShareSecurityGuard), which would unconditionally
      // demand a share token and 403 anonymous requests to public shares.
      if (this._config.get("security.allowAdminAccessAllShares")) {
        const user = await this.authenticateUser(context);
        if (user?.isAdmin) {
          return true;
        }
      }

      if (
        moment().isAfter(share.expiration) &&
        !moment(share.expiration).isSame(0)
      ) {
        throw new NotFoundException(this._i18n.t("file.notFound"));
      }

      // same rule as ShareSecurityGuard, a direct file link must not get
      // around it
      if (share.reverseShare && !share.reverseShare.publicAccess) {
        const user = await this.authenticateUser(context);
        if (
          share.creatorId !== user?.id &&
          share.reverseShare.creatorId !== user?.id
        )
          throw new ForbiddenException(
            this._i18n.t("share.privateShare"),
            "private_share",
          );
      }

      if (share.security?.restrictToRecipients) {
        const user = await this.authenticateUser(context);
        const isCreator = user && share.creatorId === user.id;
        const isRecipient = await this.isRecipient(share, user);

        if (!isCreator && !isRecipient) {
          throw new ForbiddenException(
            this._i18n.t("share.restrictedToRecipients"),
            "share_restricted_to_recipients",
          );
        }
      }

      if (share.security?.password)
        throw new ForbiddenException(this._i18n.t("file.passwordProtected"));

      await this._shareService.increaseViewCount(share, request.ip);
      return true;
    } else {
      return super.canActivate(context);
    }
  }
}
