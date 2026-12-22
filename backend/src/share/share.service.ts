import { pendingEncryptedUsage } from "../file/quarantineQuota";
import { requireSender, exclusive, checkCapacity } from "../file/encrypted";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { JwtService, JwtSignOptions } from "@nestjs/jwt";
import { Prisma, Share, User, ShareSecurity } from "@prisma/client";
import * as archiver from "archiver";
import { pipeline } from "stream/promises";
import * as argon from "argon2";
import * as crypto from "crypto";
import * as fs from "fs";
import * as moment from "moment";
import { resolve, sep } from "path";
import { I18nService } from "nestjs-i18n";
import { AuditLogService } from "src/auditLog/auditLog.service";
import { ClamScanService } from "src/clamscan/clamscan.service";
import { ConfigService } from "src/config/config.service";
import { EmailService } from "src/email/email.service";
import { FileService } from "src/file/file.service";
import { PrismaService } from "src/prisma/prisma.service";
import { ReverseShareService } from "src/reverseShare/reverseShare.service";
import { ShareAccessLogService } from "src/shareAccessLog/shareAccessLog.service";
import { SystemService } from "src/system/system.service";
import {
  isStorableDate,
  parseRelativeDateToAbsolute,
} from "src/utils/date.util";
import { byteToHumanSizeString } from "src/utils/fileSize.util";
import {
  getShareSizeLimit,
  getUserActiveStorageUsage,
} from "src/utils/storageQuota.util";
import { SHARE_DIRECTORY } from "../constants";
import { CreateShareDTO } from "./dto/createShare.dto";
import { UpdateShareDTO } from "./dto/updateShare.dto";
import { hasConfirmedEmail } from "./recipientEmail.util";

// existsSync follows the disk's own rules, so on a case-insensitive one it
// also finds a folder whose name differs only in case. An id that would
// leave the shares folder counts as taken.
const shareFolderExists = (id: string) => {
  const shareRoot = resolve(SHARE_DIRECTORY);
  const path = resolve(shareRoot, id);
  if (!path.startsWith(shareRoot + sep)) return true;
  return fs.existsSync(path);
};

@Injectable()
export class ShareService {
  private readonly logger = new Logger(ShareService.name);
  private readonly activeZipBuilds = new Set<string>();

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private fileService: FileService,
    private emailService: EmailService,
    private config: ConfigService,
    private jwtService: JwtService,
    private reverseShareService: ReverseShareService,
    private clamScanService: ClamScanService,
    private systemService: SystemService,
    private shareAccessLogService: ShareAccessLogService,
    private readonly i18n: I18nService,
    private auditLog: AuditLogService,
  ) {}

  async create(
    share: CreateShareDTO,
    user?: User,
    reverseShareToken?: string,
    ip?: string,
  ) {
    // a cookie left over from an expired or used up reverse share must not
    // pull a signed in user's share into it
    const reverseShare =
      reverseShareToken &&
      (await this.reverseShareService.isValid(reverseShareToken))
        ? await this.reverseShareService.getByToken(reverseShareToken)
        : null;
    let projectedBytes = share.size ?? 0;
    if (share.encrypted) {
      requireSender(user);
      if (
        reverseShare ||
        this.configService.get("s3.enabled") ||
        share.recipients?.length ||
        share.security?.restrictToRecipients
      )
        throw new BadRequestException(
          "Encrypted shares require local storage and manual link delivery",
        );
      if (!(await this.clamScanService.available()))
        throw new ServiceUnavailableException(
          this.i18n.t("share.scannerUnavailable"),
        );
      const stored = await checkCapacity(
        share.size ?? 0,
        Number(this.config.get("share.chunkSize")),
      );
      const pending = await pendingEncryptedUsage(this.prisma, user.id);
      if (
        stored + pending.total >
        getShareSizeLimit({ creator: user }, this.config.get("share.maxSize"))
      )
        throw new BadRequestException(this.i18n.t("file.maxSizeExceeded"));
      projectedBytes = stored + pending.partial;
    }
    const quotaOwner = reverseShare ? reverseShare.creator : user;

    // an upload into someone else's reverse share is their inbound share and
    // is not limited by the uploader's sharing rights. Uploading into one's
    // own reverse share is just sharing, so the limits apply.
    const ownReverseShare =
      !!reverseShare && reverseShare.creator?.id === user?.id;
    if (user && (!reverseShare || ownReverseShare)) {
      if (user.allowShare === false) {
        throw new ForbiddenException(this.i18n.t("share.notAllowedToShare"));
      }

      if (user.maxShares != null && user.maxShares > 0) {
        const activeSharesCount = await this.prisma.share.count({
          where: {
            creatorId: user.id,
            uploadLocked: true,
            OR: [
              { expiration: { gt: new Date() } },
              { expiration: { equals: moment(0).toDate() } },
            ],
          },
        });
        if (activeSharesCount >= user.maxShares) {
          throw new BadRequestException(
            this.i18n.t("share.maxSharesExceeded", {
              args: { max: user.maxShares },
            }),
          );
        }
      }
    }

    if (projectedBytes) {
      const systemInfo = await this.systemService.getSystemInfo();
      if (
        systemInfo &&
        systemInfo.total - systemInfo.used < (share.size ?? 0)
      ) {
        throw new BadRequestException(this.i18n.t("share.notEnoughSpace"));
      }

      if (quotaOwner?.storageQuotaLimit) {
        const quotaLimit = parseInt(quotaOwner.storageQuotaLimit);
        const activeStorageUsage = await getUserActiveStorageUsage(
          this.prisma,
          quotaOwner.id,
        );

        const projectedUsage = activeStorageUsage + projectedBytes;
        if (projectedUsage > quotaLimit) {
          const exceededBytes = projectedUsage - quotaLimit;
          const exceededSize = byteToHumanSizeString(exceededBytes);
          throw new BadRequestException(
            reverseShare
              ? this.i18n.t("share.reverseShareQuotaExceeded", {
                  args: { exceededSize },
                })
              : this.i18n.t("share.storageQuotaExceeded", {
                  args: { exceededSize },
                }),
          );
        }
      }
    }

    if (!(await this.isShareIdAvailable(share.id)).isAvailable)
      throw new BadRequestException(this.i18n.t("share.idInUse"));

    if (!share.security || Object.keys(share.security).length == 0)
      share.security = undefined;

    if (share.security?.restrictToRecipients && share.security?.password) {
      throw new BadRequestException(
        "Cannot set a password on a share restricted to recipients.",
      );
    }

    if (share.security?.password) {
      share.security.password = await argon.hash(share.security.password);
    }

    if (
      this.configService.get("share.enableUserRecipients") &&
      share.security?.restrictToRecipients
    ) {
      if (!share.recipients?.length) {
        throw new BadRequestException(
          "A share restricted to recipients must have at least one recipient.",
        );
      }
      // Note: we intentionally do NOT check whether the recipient emails belong
      // to registered accounts. Doing so would leak which emails have an account
      // (account enumeration). Recipients who aren't registered yet simply sign
      // up to gain access (see ShareSecurityGuard); if signups are disabled they
      // can't access it.
    }

    let expirationDate: Date;

    // If share is created by a reverse share token override the expiration date
    if (reverseShare) {
      expirationDate = reverseShare.shareExpiration;
    } else {
      expirationDate = this.parseExpiration(share.expiration);
      if (!user?.isAdmin) {
        this.validateExpiration(expirationDate);
      }
    }

    // The id comes from the client. A folder already there belongs to
    // another share: one whose rows are gone but whose files are not, or one
    // whose id differs only in case on a case-insensitive disk. Reusing it
    // would hand that share's files and zip to this one.
    if (shareFolderExists(share.id)) {
      throw new BadRequestException(this.i18n.t("share.idInUse"));
    }
    fs.mkdirSync(`${SHARE_DIRECTORY}/${share.id}`, {
      recursive: true,
    });

    const {
      size: _size,
      security: _security,
      recipients: _recipients,
      expiration: _expiration,
      ...shareData
    } = share;

    const shareTuple = await this.prisma.share.create({
      data: {
        ...shareData,
        encrypted: share.encrypted === true,
        expiration: expirationDate,
        creator: { connect: user ? { id: user.id } : undefined },
        security: { create: share.security },
        recipients: {
          // one row, and so one mail, per address however often it is listed
          create: share.recipients
            ? [
                ...new Set(
                  share.recipients.map((email) => email.toLowerCase().trim()),
                ),
              ].map((email) => ({ email }))
            : [],
        },
        storageProvider:
          !share.encrypted && this.configService.get("s3.enabled")
            ? "S3"
            : "LOCAL",
      },
    });

    if (reverseShare) {
      // Assign share to reverse share token
      await this.prisma.reverseShare.update({
        where: { token: reverseShareToken },
        data: {
          shares: {
            connect: { id: shareTuple.id },
          },
        },
      });
    }

    if (ip) await this.shareAccessLogService.log(shareTuple.id, ip, "CREATED");

    return shareTuple;
  }

  // the other download all modes keep no zip on disk
  private zipsInBackground() {
    return this.config.get("share.downloadAll") === "zip-prebuilt";
  }

  // Runs in the background, so it must never reject: nothing would catch it
  // and an unhandled rejection stops the whole process.
  async createZip(shareId: string) {
    // the id is validated before it gets here, this keeps it that way should
    // a new caller forget
    const shareRoot = resolve(SHARE_DIRECTORY);
    const path = resolve(shareRoot, shareId);
    if (!path.startsWith(shareRoot + sep)) {
      this.logger.error(
        `Refusing to zip outside the share directory: ${shareId}`,
      );
      return;
    }
    const zipPath = resolve(path, "archive.zip");
    const partPath = `${zipPath}.part`;

    if (this.activeZipBuilds.has(shareId)) return;
    this.activeZipBuilds.add(shareId);

    try {
      // each share keeps the storage it was uploaded to. An S3 share is
      // zipped on the fly while it downloads, there is nothing to build.
      const share = await this.prisma.share.findUnique({
        where: { id: shareId },
        select: { storageProvider: true },
      });
      if (!share) return;
      if (share.storageProvider == "S3") {
        await this.prisma.share.update({
          where: { id: shareId },
          data: { isZipReady: true },
        });
        return;
      }

      const files = await this.prisma.file.findMany({ where: { shareId } });
      const archive = archiver("zip", {
        zlib: { level: this.config.get("share.zipCompressionLevel") },
      });

      // a missing file is only a warning to archiver, which would then hand
      // out a zip without it. A stream handed to append never ends at all.
      archive.on("warning", (err) => archive.destroy(err));
      for (const file of files) {
        archive.file(`${path}/${file.id}`, { name: file.name });
      }

      // pipeline only settles once both streams are closed, so the share is
      // never marked ready while a recipient could still get half of the zip,
      // and on failure the cleanup below cannot race the file being written.
      // finalize fails with the same error pipeline reports.
      // written under another name and renamed when complete, so a download
      // that comes early finds no zip instead of half of one
      const written = pipeline(archive, fs.createWriteStream(partPath));
      archive.finalize().catch(() => undefined);
      await written;
      await fs.promises.rename(partPath, zipPath);

      await this.prisma.share.update({
        where: { id: shareId },
        data: { isZipReady: true },
      });
    } catch (e) {
      this.logger.error(`Could not create the zip of share ${shareId}`, e);
      await fs.promises.rm(partPath, { force: true }).catch(() => undefined);
    } finally {
      this.activeZipBuilds.delete(shareId);
    }
  }

  async encryptedStatus(id: string) {
    const share = await this.prisma.share.findUnique({
      where: { id },
      select: { encrypted: true, scanStatus: true, uploadLocked: true },
    });
    if (!share?.encrypted || !share.uploadLocked) throw new NotFoundException();
    return { status: share.scanStatus };
  }

  async complete(id: string, encrypted = false) {
    return encrypted ? exclusive(id, () => this.finish(id)) : this.finish(id);
  }

  private async finish(id: string) {
    const share = await this.prisma.share.findUnique({
      where: { id },
      include: {
        files: true,
        recipients: true,
        creator: true,
        reverseShare: { include: { creator: true } },
      },
    });

    if (!share) throw new NotFoundException();
    if (share.encrypted) requireSender(share.creator);
    if (await this.isShareCompleted(id))
      throw new BadRequestException(this.i18n.t("share.alreadyCompleted"));

    if (share.files.length == 0)
      throw new BadRequestException(
        this.i18n.t("share.completionRequiresFile"),
      );

    if (
      share.creator &&
      (!share.reverseShare ||
        share.reverseShare.creator?.id === share.creator.id)
    ) {
      if (share.creator.allowShare === false) {
        throw new ForbiddenException(this.i18n.t("share.notAllowedToShare"));
      }

      if (share.creator.maxShares != null && share.creator.maxShares > 0) {
        const activeSharesCount = await this.prisma.share.count({
          where: {
            creatorId: share.creator.id,
            uploadLocked: true,
            OR: [
              { expiration: { gt: new Date() } },
              { expiration: { equals: moment(0).toDate() } },
            ],
          },
        });
        if (activeSharesCount >= share.creator.maxShares) {
          throw new BadRequestException(
            this.i18n.t("share.maxSharesExceeded", {
              args: { max: share.creator.maxShares },
            }),
          );
        }
      }
    }

    // The share is claimed in one conditional write before anything else
    // happens. Two completions at once used to both pass the checks above
    // and mail every recipient twice. Locking it here also keeps late upload
    // chunks out before the virus scan lists the files.
    const { count: claimed } = await this.prisma.share.updateMany({
      where: { id, uploadLocked: false },
      data: { uploadLocked: true },
    });
    if (claimed === 0)
      throw new BadRequestException(this.i18n.t("share.alreadyCompleted"));
    const giveBack = () =>
      this.prisma.share.updateMany({
        where: { id },
        data: { uploadLocked: false },
      });

    // counted again now that this share is one of them, two completions at
    // once both saw room for one more
    const maxShares = share.creator?.maxShares;
    if (
      maxShares != null &&
      maxShares > 0 &&
      share.creator &&
      (!share.reverseShare ||
        share.reverseShare.creator?.id === share.creator.id)
    ) {
      const active = await this.prisma.share.count({
        where: {
          creatorId: share.creator.id,
          uploadLocked: true,
          OR: [
            { expiration: { gt: new Date() } },
            { expiration: { equals: moment(0).toDate() } },
          ],
        },
      });
      if (active > maxShares) {
        await giveBack();
        throw new BadRequestException(
          this.i18n.t("share.maxSharesExceeded", { args: { max: maxShares } }),
        );
      }
    }

    // A use is taken in one conditional write, so two uploads finishing at
    // the same time cannot both get the last one
    if (share.reverseShare) {
      const { count } = await this.prisma.reverseShare.updateMany({
        where: { id: share.reverseShare.id, remainingUses: { gt: 0 } },
        data: { remainingUses: { decrement: 1 } },
      });
      if (count === 0) {
        await giveBack();
        throw new BadRequestException(this.i18n.t("reverseShare.usedUp"));
      }
    }

    if (share.encrypted) {
      void this.clamScanService.scanEncrypted(share);
      this.auditLog.log("SHARE_CREATE", {
        resourceId: id,
        metadata: { encrypted: true, files: share.files.length },
      });
      return {
        id: share.id,
        encrypted: true,
        notifyReverseShareCreator: undefined,
      };
    }
    // Asynchronously create a zip of all files
    if (share.files.length > 1 && this.zipsInBackground())
      void this.createZip(id);

    const recipientEmails = share.recipients.map((r) => r.email);
    const matchedUsers =
      recipientEmails.length > 0
        ? await this.prisma.user.findMany({
            where: { email: { in: recipientEmails } },
            select: {
              id: true,
              email: true,
              displayName: true,
              username: true,
              isActivated: true,
              activationToken: true,
              confirmedEmail: true,
            },
          })
        : [];
    const userByEmail = new Map(matchedUsers.map((u) => [u.email, u]));

    // Send email for each recipient
    for (const recipient of share.recipients) {
      const userDetails = userByEmail.get(recipient.email);

      await this.emailService.sendMailToShareRecipients(
        recipient.email,
        recipient.id,
        share.id,
        share.creator || share.reverseShare?.creator,
        share.description,
        share.expiration,
        userDetails?.displayName || userDetails?.username,
      );
    }

    // Auto-link email recipients who are registered users so the share appears in their dashboard
    const verificationEnabled = this.configService.get(
      "security.enableEmailVerification",
    );
    const confirmedUsers = matchedUsers.filter((u) =>
      hasConfirmedEmail(u, verificationEnabled),
    );
    if (
      this.configService.get("share.enableUserRecipients") &&
      confirmedUsers.length > 0
    ) {
      // Batch upserts inside a transaction to improve performance and maintain correctness.
      // This reduces transaction overhead, although it does not completely eliminate N+1 statements.
      // A true bulk findMany + createMany would be unsafe here due to potential unique constraint
      // violations during concurrent requests (as skipDuplicates is not supported by SQLite in Prisma).
      await this.prisma.$transaction(
        confirmedUsers.map((matchedUser) =>
          this.prisma.shareUserRecipient.upsert({
            where: {
              userId_shareId: { userId: matchedUser.id, shareId: share.id },
            },
            create: { userId: matchedUser.id, shareId: share.id },
            update: {},
          }),
        ),
      );
    }

    const notifyReverseShareCreator = share.reverseShare
      ? this.config.get("smtp.enabled") &&
        share.reverseShare.sendEmailNotification
      : undefined;

    if (notifyReverseShareCreator) {
      await this.emailService.sendMailToReverseShareCreator(
        share.reverseShare.creator.email,
        share.id,
        share.reverseShare.creator.displayName ||
          share.reverseShare.creator.username,
      );
    }

    // locked above, before the scan lists the files. The upload paths check
    // the lock again before a file lands, so nothing arrives after it.
    const updatedShare = await this.prisma.share.findUnique({ where: { id } });

    // Check if any file is malicious with ClamAV
    void this.clamScanService.checkAndRemove(share.id);

    this.auditLog.log("SHARE_CREATE", {
      resourceId: id,
      resourceName: share.name ?? id,
      metadata: {
        files: share.files.length,
        size: share.files.reduce((n, f) => n + parseInt(f.size), 0),
        reverseShareId: share.reverseShare?.id,
      },
    });

    return {
      ...updatedShare,
      notifyReverseShareCreator,
    };
  }

  async revertComplete(id: string) {
    const share = await this.prisma.share.findUnique({
      where: { id },
      include: { reverseShare: true },
    });

    if (!share) throw new NotFoundException(this.i18n.t("share.notFound"));

    if (share.encrypted) throw new ForbiddenException();
    // Reopened in one conditional write, and only the request that actually
    // turned the lock off gives back the reverse share use completing took.
    // Two reopenings at once used to both refund it.
    const { count: reopened } = await this.prisma.share.updateMany({
      where: { id, uploadLocked: true },
      data: { uploadLocked: false, isZipReady: false },
    });
    if (reopened === 1 && share.reverseShare) {
      await this.prisma.reverseShare.update({
        where: { id: share.reverseShare.id },
        data: { remainingUses: { increment: 1 } },
      });
    }

    // the prebuilt zip is a copy of the files as they were. Once the share is
    // reopened files can be removed, and the old zip would keep serving them.
    await this.discardPrebuiltZip(id);

    return this.prisma.share.findUnique({ where: { id } });
  }

  private async discardPrebuiltZip(shareId: string) {
    const shareRoot = resolve(SHARE_DIRECTORY);
    const path = resolve(shareRoot, shareId);
    if (!path.startsWith(shareRoot + sep)) return;
    const zipPath = resolve(path, "archive.zip");
    await fs.promises.rm(zipPath, { force: true });
    await fs.promises.rm(`${zipPath}.part`, { force: true });
  }

  async getShares() {
    const shares = await this.prisma.share.findMany({
      orderBy: {
        expiration: "desc",
      },
      include: { files: true, creator: true, security: true, recipients: true },
    });

    return shares.map((share) => this.transformShare(share));
  }

  async getSharesByUser(userId: string) {
    const shares = await this.prisma.share.findMany({
      where: {
        creator: { id: userId },
        uploadLocked: true,
        // We want to grab any shares that are not expired or have their expiration date set to "never" (unix 0)
        OR: [
          { expiration: { gt: new Date() } },
          { expiration: { equals: moment(0).toDate() } },
        ],
      },
      orderBy: {
        expiration: "desc",
      },
      include: { recipients: true, files: true, security: true, creator: true },
    });

    return shares.map((share) => this.transformShare(share));
  }

  async get(id: string): Promise<any> {
    const share = await this.prisma.share.findUnique({
      where: { id },
      include: {
        files: {
          orderBy: {
            name: "asc",
          },
        },
        creator: true,
        security: true,
      },
    });

    if (share?.removedReason)
      throw new NotFoundException(share.removedReason, "share_removed");

    if (!share || !share.uploadLocked)
      throw new NotFoundException(this.i18n.t("share.notFound"));
    return {
      ...share,
      hasPassword: !!share.security?.password,
    };
  }

  async getMetaData(id: string) {
    const share = await this.prisma.share.findUnique({
      where: { id },
      include: { _count: { select: { files: true } } },
    });

    if (!share || !share.uploadLocked)
      throw new NotFoundException(this.i18n.t("share.notFound"));

    // a zip that failed or was cut short by a restart gets another go
    if (
      !share.encrypted &&
      !share.isZipReady &&
      share._count.files > 1 &&
      this.zipsInBackground()
    )
      void this.createZip(id);

    return share;
  }

  async remove(shareId: string, isDeleterAdmin = false) {
    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
    });

    if (!share) throw new NotFoundException(this.i18n.t("share.notFound"));

    if (!share.creatorId && !isDeleterAdmin)
      throw new ForbiddenException(this.i18n.t("share.anonymousNoDelete"));

    await this.fileService.deleteAllFiles(shareId);
    await this.prisma.share.delete({ where: { id: shareId } });
  }

  async expire(shareId: string) {
    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
    });

    if (!share) throw new NotFoundException(this.i18n.t("share.notFound"));

    if (!share.creatorId) {
      throw new ForbiddenException(this.i18n.t("share.anonymousNoExpire"));
    }

    await this.prisma.share.update({
      where: { id: shareId },
      data: { expiration: moment().toDate() },
    });
  }

  // Blocking hides a share from everyone but admins and keeps the files on
  // disk, so a report can be looked into instead of deleted straight away.
  async block(shareId: string, reason?: string) {
    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
    });
    if (!share) throw new NotFoundException(this.i18n.t("share.notFound"));

    return this.prisma.share.update({
      where: { id: shareId },
      data: { blockedAt: new Date(), blockedReason: reason || null },
    });
  }

  async unblock(shareId: string) {
    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
    });
    if (!share) throw new NotFoundException(this.i18n.t("share.notFound"));

    return this.prisma.share.update({
      where: { id: shareId },
      data: { blockedAt: null, blockedReason: null },
    });
  }

  // Admin triggered ClamAV rescan. The scan itself runs in the background,
  // same as after an upload, so the caller only gets the share back to PENDING.
  async rescan(shareId: string) {
    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
      include: { _count: { select: { files: true } } },
    });

    if (!share) throw new NotFoundException(this.i18n.t("share.notFound"));

    if (share.encrypted) throw new ForbiddenException();
    // an infected share has already had its files removed, rescanning it
    // would find nothing and quietly mark it clean
    if (share.removedReason || share._count.files === 0)
      throw new BadRequestException(this.i18n.t("share.nothingToScan"));

    await this.prisma.share.update({
      where: { id: shareId },
      data: { scanStatus: "PENDING" },
    });

    void this.clamScanService.checkAndRemove(shareId);
  }

  async update(
    shareId: string,
    body: UpdateShareDTO,
    user?: User,
    share?: Share & { security?: ShareSecurity },
  ) {
    const currentShare =
      share ||
      (await this.prisma.share.findUnique({
        where: { id: shareId },
        include: { security: true },
      }));

    if (currentShare.encrypted) throw new ForbiddenException();
    if (body.security?.password && currentShare.security?.restrictToRecipients)
      throw new BadRequestException(
        "Cannot set a password on a share restricted to recipients.",
      );
    const isUpdaterAdmin = user?.isAdmin === true;
    if (!currentShare.creatorId && !isUpdaterAdmin) {
      throw new ForbiddenException(this.i18n.t("share.anonymousNoUpdate"));
    }

    let expirationDate: Date | undefined;
    if (body.expiration !== undefined) {
      expirationDate = this.parseExpiration(body.expiration);
      if (!user?.isAdmin) {
        this.validateExpiration(expirationDate);
        await this.validateReverseShareExpiration(
          currentShare.reverseShareId,
          expirationDate,
          user,
        );
        await this.validateReactivation(currentShare, expirationDate);
      }
    }

    const data: Prisma.ShareUpdateInput = {
      name: body.name !== undefined ? body.name || null : undefined,
      description:
        body.description !== undefined ? body.description || null : undefined,
      expiration: expirationDate,
    };

    await this.prisma.share.update({
      where: { id: shareId },
      data,
    });

    if (body.security) {
      await this.updateSecurity(shareId, body, currentShare.security);
    }

    const updatedShare = await this.prisma.share.findUnique({
      where: { id: shareId },
      include: { creator: true, files: true, recipients: true, security: true },
    });

    return this.transformShare(updatedShare);
  }

  // A share made through a reverse share gets that reverse share's
  // expiration on creation, and its files count against the reverse share
  // owner's quota. The uploader may shorten it, not keep the files longer.
  private async validateReverseShareExpiration(
    reverseShareId: string | null,
    expiration: Date,
    user?: User,
  ) {
    if (!reverseShareId) return;
    const reverseShare = await this.prisma.reverseShare.findUnique({
      where: { id: reverseShareId },
      select: { creatorId: true, shareExpiration: true },
    });
    if (!reverseShare || reverseShare.creatorId === user?.id) return;

    const never = expiration.getTime() === 0;
    if (never || expiration > reverseShare.shareExpiration) {
      throw new BadRequestException(this.i18n.t("share.maxExpirationExceeded"));
    }
  }

  // Quota and maxShares only count shares that have not expired, so an
  // expired share that keeps its files falls out of both. Moving its
  // expiration back has to pass the same limits as completing it did.
  private async validateReactivation(current: Share, expiration: Date) {
    const now = new Date();
    const wasExpired =
      current.uploadLocked &&
      current.expiration.getTime() !== 0 &&
      current.expiration < now;
    const becomesActive = expiration.getTime() === 0 || expiration > now;
    if (!wasExpired || !becomesActive) return;

    const share = await this.prisma.share.findUnique({
      where: { id: current.id },
      include: {
        files: true,
        creator: true,
        reverseShare: { include: { creator: true } },
      },
    });

    const ownShare =
      share.creator &&
      (!share.reverseShare || share.reverseShare.creatorId === share.creatorId);
    const maxShares = share.creator?.maxShares;
    if (ownShare && maxShares != null && maxShares > 0) {
      const active = await this.prisma.share.count({
        where: {
          creatorId: share.creatorId,
          uploadLocked: true,
          OR: [
            { expiration: { gt: now } },
            { expiration: { equals: moment(0).toDate() } },
          ],
        },
      });
      if (active >= maxShares)
        throw new BadRequestException(
          this.i18n.t("share.maxSharesExceeded", { args: { max: maxShares } }),
        );
    }

    const quotaOwner = share.reverseShare
      ? share.reverseShare.creator
      : share.creator;
    if (quotaOwner?.storageQuotaLimit) {
      const size = share.files.reduce((n, f) => n + parseInt(f.size), 0);
      const exceededBytes =
        (await getUserActiveStorageUsage(this.prisma, quotaOwner.id)) +
        size -
        parseInt(quotaOwner.storageQuotaLimit);
      if (exceededBytes > 0)
        throw new BadRequestException(
          this.i18n.t("file.storageQuotaExceeded", {
            args: { exceededSize: byteToHumanSizeString(exceededBytes) },
          }),
        );
    }
  }

  private async updateSecurity(
    shareId: string,
    body: UpdateShareDTO,
    currentSecurity?: ShareSecurity,
  ) {
    const nextPassword = body.security.removePassword
      ? null
      : body.security.password
        ? await argon.hash(body.security.password)
        : currentSecurity?.password;
    const nextMaxViews =
      body.security.maxViews !== undefined
        ? body.security.maxViews
        : currentSecurity?.maxViews;

    // restrictToRecipients lives in the same row, so the row only goes away
    // when nothing in it is still in force
    if (
      !nextPassword &&
      !nextMaxViews &&
      !currentSecurity?.restrictToRecipients
    ) {
      if (currentSecurity) {
        await this.prisma.shareSecurity.delete({ where: { shareId } });
      }
      return;
    }

    await this.prisma.shareSecurity.upsert({
      where: { shareId },
      create: {
        share: { connect: { id: shareId } },
        password: nextPassword,
        maxViews: nextMaxViews,
      },
      update: {
        password: nextPassword,
        maxViews: nextMaxViews,
      },
    });
  }

  async isShareCompleted(id: string) {
    return (await this.prisma.share.findUnique({ where: { id } })).uploadLocked;
  }

  async getReceivedShares(userId: string) {
    return this.prisma.shareUserRecipient.findMany({
      where: { userId },
      select: {
        id: true,
        share: {
          select: {
            id: true,
            name: true,
            expiration: true,
            creator: { select: { username: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  private transformShare(share: any) {
    return {
      ...share,
      size:
        share.files?.reduce((acc, file) => acc + parseInt(file.size), 0) ?? 0,
      recipients: share.recipients?.map((recipient) => recipient.email) ?? [],
      security: {
        maxViews: share.security?.maxViews,
        passwordProtected: !!share.security?.password,
        restrictToRecipients: !!share.security?.restrictToRecipients,
      },
    };
  }

  private parseExpiration(expiration: string) {
    if (expiration === "never") return moment(0).toDate();

    if (
      /^\d+-(minute|hour|day|week|month|year|minutes|hours|days|weeks|months|years)$/.test(
        expiration,
      )
    ) {
      const relative = parseRelativeDateToAbsolute(expiration);
      if (isStorableDate(relative)) return relative;
    } else {
      const absoluteExpiration = moment(expiration, moment.ISO_8601, true);
      if (
        absoluteExpiration.isValid() &&
        isStorableDate(absoluteExpiration.toDate())
      )
        return absoluteExpiration.toDate();
    }

    throw new BadRequestException(this.i18n.t("share.invalidExpiration"));
  }

  private validateExpiration(expiration: Date) {
    const expiresNever = moment(expiration).isSame(0);
    const maxExpiration = this.config.get("share.maxExpiration");

    if (
      maxExpiration.value !== 0 &&
      (expiresNever ||
        expiration >
          moment()
            .add(maxExpiration.value, maxExpiration.unit)
            // the browser sends a date from its own calendar, which runs an
            // hour longer over a clock change, and its clock may be off a bit
            .add(2, "hours")
            .toDate())
    ) {
      throw new BadRequestException(this.i18n.t("share.maxExpirationExceeded"));
    }
  }

  async isShareIdAvailable(id: string) {
    const share = await this.prisma.share.findUnique({ where: { id } });
    return { isAvailable: !share && !shareFolderExists(id) };
  }

  async getAccessLogs(shareId: string) {
    return this.shareAccessLogService.findByShare(shareId);
  }

  // Checks the limit and counts the view in one conditional write, so two
  // visitors at the same time cannot both get the last view
  async increaseViewCount(
    share: Share & { security?: ShareSecurity | null },
    ip?: string,
  ) {
    const maxViews = share.security?.maxViews;
    const { count } = await this.prisma.share.updateMany({
      where: { id: share.id, ...(maxViews && { views: { lt: maxViews } }) },
      data: { views: { increment: 1 } },
    });
    if (count === 0) {
      throw new ForbiddenException(
        this.i18n.t("share.maxViewsExceeded"),
        "share_max_views_exceeded",
      );
    }
    if (ip) await this.shareAccessLogService.log(share.id, ip, "VIEWED");
  }

  async getShareToken(shareId: string, password: string, ip?: string) {
    const share = await this.prisma.share.findFirst({
      where: { id: shareId },
      include: {
        security: true,
      },
    });

    if (share?.security?.password) {
      if (!password) {
        throw new ForbiddenException(
          this.i18n.t("file.passwordProtected"),
          "share_password_required",
        );
      }

      const isPasswordValid = await argon.verify(
        share.security.password,
        password,
      );
      if (!isPasswordValid) {
        throw new ForbiddenException(
          this.i18n.t("share.wrongPassword"),
          "wrong_password",
        );
      }
    }

    await this.increaseViewCount(share, ip);
    return this.generateShareToken(share);
  }

  async generateShareToken(share: Share & { security?: ShareSecurity }) {
    const { id: shareId, expiration, createdAt, security } = share;

    const tokenPayload = {
      shareId,
      shareCreatedAt: moment(createdAt).unix(),
      sharePasswordSignature: this.getSharePasswordSignature(
        security?.password,
      ),
      iat: moment().unix(),
    };

    const tokenOptions: JwtSignOptions = {
      secret: this.config.get("internal.jwtSecret"),
    };

    if (!moment(expiration).isSame(0)) {
      const diffSeconds = moment(expiration).diff(new Date(), "seconds");
      // Default to a 1 hour token if the share is expired but being viewed by an admin
      tokenOptions.expiresIn = diffSeconds > 0 ? diffSeconds : 3600;
    }

    return this.jwtService.sign(tokenPayload, tokenOptions);
  }

  async verifyShareToken(
    share: Share & { security?: ShareSecurity },
    token: string,
  ) {
    const { expiration, createdAt, security } = share;

    try {
      const claims = this.jwtService.verify(token, {
        secret: this.config.get("internal.jwtSecret"),
        // Ignore expiration if expiration is 0
        ignoreExpiration: moment(expiration).isSame(0),
      });

      return (
        claims.shareId == share.id &&
        claims.shareCreatedAt == moment(createdAt).unix() &&
        (!security?.password ||
          claims.sharePasswordSignature ===
            this.getSharePasswordSignature(security.password))
      );
    } catch {
      return false;
    }
  }

  private getSharePasswordSignature(password?: string) {
    if (!password) return undefined;

    return crypto
      .createHmac("sha512", this.config.get("internal.jwtSecret"))
      .update(password)
      .digest("hex");
  }
}
