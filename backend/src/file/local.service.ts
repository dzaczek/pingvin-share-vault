import { pendingEncryptedUsage, withOwnerQuota } from "./quarantineQuota";
import { frame, appendPair, overhead, requireSender } from "./encrypted";
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import * as archiver from "archiver";
import * as crypto from "crypto";
import { createReadStream, existsSync } from "fs";
import * as fs from "fs/promises";
import * as mime from "mime-types";
import { I18nService } from "nestjs-i18n";
import { resolve, sep } from "path";
import { ConfigService } from "src/config/config.service";
import { PrismaService } from "src/prisma/prisma.service";
import { byteToHumanSizeString } from "src/utils/fileSize.util";
import {
  getShareSizeLimit,
  getUserActiveStorageUsage,
} from "src/utils/storageQuota.util";
import { validate as isValidUUID } from "uuid";
import { SHARE_DIRECTORY } from "../constants";
import { Readable } from "stream";
import * as rangeParser from "range-parser";
import { File } from "./file.service";
import { streamedZipLevel } from "./zipLevel";
import { safeFileName } from "src/utils/fileName.util";

@Injectable()
export class LocalFileService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private readonly i18n: I18nService,
  ) {}

  async create(
    data: string,
    chunk: { index: number; total: number; encrypted?: boolean },
    file: { id?: string; name: string },
    shareId: string,
  ) {
    if (!file.id) {
      file.id = crypto.randomUUID();
    } else if (!isValidUUID(file.id)) {
      throw new BadRequestException(this.i18n.t("file.invalidIdFormat"));
    }

    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
      include: {
        files: true,
        reverseShare: { include: { creator: true } },
        creator: true,
      },
    });

    if (!share) throw new NotFoundException();
    if (share.uploadLocked)
      throw new BadRequestException(this.i18n.t("file.alreadyCompleted"));

    if (!!share.encrypted !== !!chunk.encrypted)
      throw new BadRequestException("Upload format mismatch");
    if (share.encrypted) requireSender(share.creator);
    const raw = Buffer.from(data, "base64");
    const pair = share.encrypted
      ? frame(
          raw,
          chunk.index,
          chunk.total,
          Number(this.config.get("share.chunkSize")),
        )
      : null;
    const buffer = pair?.stored ?? raw;
    if (pair && share.files.some((f) => f.id === file.id)) {
      if (chunk.index === chunk.total - 1) return file;
      throw new BadRequestException("File already stored");
    }
    const owner = share.reverseShare?.creator ?? share.creator;
    const write = async () => {
      let diskFileSize: number;
      try {
        diskFileSize = (
          await fs.stat(`${SHARE_DIRECTORY}/${shareId}/${file.id}.tmp-chunk`)
        ).size;
      } catch {
        diskFileSize = 0;
      }

      // If the sent chunk index and the expected chunk index doesn't match throw an error
      const chunkSize = pair
        ? pair.capacity + overhead
        : this.config.get("share.chunkSize");
      const expectedChunkIndex = Math.ceil(diskFileSize / chunkSize);

      if (expectedChunkIndex != chunk.index)
        throw new BadRequestException({
          message: this.i18n.t("file.unexpectedChunk"),
          error: "unexpected_chunk_index",
          expectedChunkIndex,
        });

      if (pair && diskFileSize !== chunk.index * chunkSize)
        throw new BadRequestException("Invalid offset");

      // Check if there is enough space on the server
      const space = await fs.statfs(SHARE_DIRECTORY);
      const availableSpace = space.bavail * space.bsize;
      if (availableSpace < buffer.byteLength) {
        throw new InternalServerErrorException(
          this.i18n.t("file.notEnoughSpace"),
        );
      }

      // Check if share size limit is exceeded
      const fileSizeSum = share.files.reduce(
        (n, { size }) => n + parseInt(size),
        0,
      );

      // partial uploads of the share's other files count too, otherwise files
      // uploading at the same time each see room for themselves
      const otherPartials = await this.otherPartialUploadsSize(
        shareId,
        file.id,
      );
      const shareSizeSum =
        fileSizeSum + otherPartials + diskFileSize + buffer.byteLength;

      const limit = getShareSizeLimit(share, this.config.get("share.maxSize"));
      const pending =
        owner && (pair || owner.storageQuotaLimit)
          ? await pendingEncryptedUsage(this.prisma, owner.id, shareId)
          : { partial: 0, total: 0 };
      if (shareSizeSum + (pair ? pending.total : 0) > limit) {
        throw new HttpException(
          this.i18n.t("file.maxSizeExceeded"),
          HttpStatus.PAYLOAD_TOO_LARGE,
        );
      }

      const quotaOwner = share.reverseShare
        ? share.reverseShare.creator
        : share.creator;
      const quotaOwnerId = share.reverseShare
        ? share.reverseShare.creatorId
        : share.creatorId;

      if (quotaOwnerId && quotaOwner?.storageQuotaLimit) {
        const quotaLimit = parseInt(quotaOwner.storageQuotaLimit);
        const activeStorageUsage = await getUserActiveStorageUsage(
          this.prisma,
          quotaOwnerId,
        );
        const projectedUsage =
          activeStorageUsage +
          pending.partial +
          otherPartials +
          diskFileSize +
          buffer.byteLength;

        if (projectedUsage > quotaLimit) {
          const exceededBytes = projectedUsage - quotaLimit;
          const exceededSize = byteToHumanSizeString(exceededBytes);
          throw new HttpException(
            share.reverseShare
              ? this.i18n.t("file.reverseShareQuotaExceeded", {
                  args: { exceededSize },
                })
              : this.i18n.t("file.storageQuotaExceeded", {
                  args: { exceededSize },
                }),
            HttpStatus.PAYLOAD_TOO_LARGE,
          );
        }
      }

      if (pair)
        await appendPair(
          share,
          file.id,
          chunk.index * pair.capacity,
          pair.clear,
          buffer,
          `${SHARE_DIRECTORY}/${shareId}/${file.id}.tmp-chunk`,
        );
      else
        await fs.appendFile(
          `${SHARE_DIRECTORY}/${shareId}/${file.id}.tmp-chunk`,
          buffer,
        );

      const isLastChunk = chunk.index == chunk.total - 1;
      if (isLastChunk) {
        // The lock was read when this chunk arrived. Completing the share in
        // the meantime locks it before the virus scan lists the files, so a
        // file landing now would never be scanned. A file already at this id
        // was scanned, it must not be swapped for other bytes either.
        const target = this.getSafeFilePath(shareId, file.id);
        const current = await this.prisma.share.findUnique({
          where: { id: shareId },
          select: { uploadLocked: true },
        });
        if (current?.uploadLocked || existsSync(target)) {
          await fs.rm(`${target}.tmp-chunk`, { force: true });
          throw new BadRequestException(
            this.i18n.t(
              current?.uploadLocked
                ? "file.alreadyCompleted"
                : "file.nameInUse",
            ),
          );
        }

        await fs.rename(
          `${SHARE_DIRECTORY}/${shareId}/${file.id}.tmp-chunk`,
          `${SHARE_DIRECTORY}/${shareId}/${file.id}`,
        );
        const fileSize = (
          await fs.stat(`${SHARE_DIRECTORY}/${shareId}/${file.id}`)
        ).size;
        await this.prisma.file.create({
          data: {
            id: file.id,
            name: file.name,
            size: fileSize.toString(),
            ...(pair
              ? { plainSize: String(fileSize - overhead * chunk.total) }
              : {}),
            share: { connect: { id: shareId } },
          },
        });
      }

      return file;
    };
    return owner && (pair || owner.storageQuotaLimit)
      ? withOwnerQuota(owner.id, write)
      : write();
  }

  async get(
    shareId: string,
    fileId: string,
    range?: { start: number; end?: number } | string,
  ): Promise<File> {
    const fileMetaData = await this.prisma.file.findFirst({
      where: { id: fileId, shareId },
    });

    if (!fileMetaData)
      throw new NotFoundException(this.i18n.t("file.notFound"));

    const totalSize = parseInt(fileMetaData.size, 10);
    let activeRange: { start: number; end: number } | undefined;
    let isRangeNotSatisfiable = false;

    if (typeof range === "string") {
      const ranges = rangeParser(totalSize, range, { combine: true });
      if (ranges === -1) {
        isRangeNotSatisfiable = true;
      } else if (Array.isArray(ranges) && ranges.length > 0 && totalSize > 0) {
        activeRange = ranges[0];
      }
    } else if (range && typeof range === "object") {
      activeRange = {
        start: range.start,
        end: range.end ?? totalSize - 1,
      };
    }

    const filePath = this.getSafeFilePath(shareId, fileId);

    const file = isRangeNotSatisfiable
      ? undefined
      : createReadStream(
          filePath,
          activeRange
            ? { start: activeRange.start, end: activeRange.end }
            : undefined,
        );

    return {
      metaData: {
        mimeType: mime.contentType(fileMetaData.name.split(".").pop()),
        ...fileMetaData,
        size: fileMetaData.size,
      },
      file,
      range: activeRange,
      isRangeNotSatisfiable,
    };
  }

  async remove(shareId: string, fileId: string) {
    const fileMetaData = await this.prisma.file.findFirst({
      where: { id: fileId, shareId },
    });

    if (!fileMetaData)
      throw new NotFoundException(this.i18n.t("file.notFound"));

    const filePath = this.getSafeFilePath(shareId, fileId);
    await fs.unlink(filePath);

    await this.prisma.file.delete({ where: { id: fileId } });
  }

  private async otherPartialUploadsSize(shareId: string, fileId: string) {
    const shareRoot = resolve(SHARE_DIRECTORY);
    const dir = resolve(shareRoot, shareId);
    if (!dir.startsWith(shareRoot + sep)) return 0;
    const names = await fs.readdir(dir).catch(() => [] as string[]);
    const sizes = await Promise.all(
      names
        .filter((n) => n.endsWith(".tmp-chunk") && n !== `${fileId}.tmp-chunk`)
        .map((n) =>
          fs
            .stat(this.getSafeFilePath(shareId, n))
            .then((s) => s.size)
            .catch(() => 0),
        ),
    );
    return sizes.reduce((a, b) => a + b, 0);
  }

  private getSafeFilePath(shareId: string, fileId: string): string {
    const baseDir = resolve(SHARE_DIRECTORY, shareId);
    const resolvedPath = resolve(baseDir, fileId);

    if (!resolvedPath.startsWith(baseDir + sep)) {
      throw new BadRequestException(this.i18n.t("file.invalidIdFormat"));
    }

    return resolvedPath;
  }

  async deleteAllFiles(shareId: string) {
    await fs.rm(`${SHARE_DIRECTORY}/${shareId}`, {
      recursive: true,
      force: true,
    });
  }

  async getZip(shareId: string): Promise<Readable> {
    const shareRoot = resolve(SHARE_DIRECTORY);
    const shareDir = resolve(shareRoot, shareId);
    if (!shareDir.startsWith(shareRoot + sep)) {
      throw new BadRequestException(this.i18n.t("file.invalidIdFormat"));
    }

    if (this.config.get("share.downloadAll") === "zip-on-the-fly") {
      const files = await this.prisma.file.findMany({ where: { shareId } });
      const paths = files.map((file) => this.getSafeFilePath(shareId, file.id));

      // checked before anything is sent: once the download runs, nest answers
      // a failed stream with the error itself, which names the path on disk
      await Promise.all(paths.map((path) => fs.access(path))).catch(() => {
        throw new NotFoundException(this.i18n.t("file.notFound"));
      });

      const archive = archiver("zip", {
        zlib: {
          level: streamedZipLevel(this.config.get("share.zipCompressionLevel")),
        },
      });
      // a missing file is only a warning to archiver, the download would then
      // look fine and be a zip without it
      archive.on("warning", () =>
        archive.destroy(new Error("A file of the share could not be read")),
      );
      // names stored before they were cleaned on upload
      files.forEach((file, i) =>
        archive.file(paths[i], { name: safeFileName(file.name) || file.id }),
      );
      archive.finalize().catch(() => undefined);
      return archive;
    }

    return new Promise((resolve, reject) => {
      const zipStream = createReadStream(
        this.getSafeFilePath(shareId, "archive.zip"),
      );

      // not built yet, or still being written under its temporary name
      zipStream.on("error", (err: NodeJS.ErrnoException) => {
        reject(
          err.code === "ENOENT"
            ? new NotFoundException(this.i18n.t("file.notFound"))
            : new InternalServerErrorException(err),
        );
      });

      zipStream.on("open", () => {
        resolve(zipStream);
      });
    });
  }
}
