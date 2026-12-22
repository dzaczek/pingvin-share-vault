import { ReadStream } from "fs";
import { stat } from "fs/promises";
import { Readable, Transform, pipeline } from "stream";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import * as contentDisposition from "content-disposition";
import { Request, Response } from "express";
import { AuditLogService } from "src/auditLog/auditLog.service";
import { AdministratorGuard } from "src/auth/guard/isAdmin.guard";
import { JwtGuard } from "src/auth/guard/jwt.guard";
import { CreateShareGuard } from "src/share/guard/createShare.guard";
import { StrictShareOwnerGuard } from "src/share/guard/strictShareOwner.guard";
import { IdValidation } from "src/share/guard/shareIdValidation.guard";
import { FileService } from "./file.service";
import { FileSecurityGuard } from "./guard/fileSecurity.guard";
import * as mime from "mime-types";

const VALID_ID_REGEX = /^[a-zA-Z0-9-]*={0,2}$/;

function getValidRecipientId(recipientId?: string): string | undefined {
  if (!recipientId) return undefined;
  return VALID_ID_REGEX.test(recipientId) ? recipientId : undefined;
}

export function trackDownload(
  res: Response,
  source: Readable,
  expected: number | undefined,
  notify: () => Promise<void>,
) {
  if (!source || res.req?.method !== "GET") return source;
  let bytes = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      bytes += chunk.length;
      done(null, chunk);
    },
  });
  pipeline(source, counter, () => {
    /* StreamableFile handles stream errors. */
  });
  res.once("close", () => {
    if (!res.writableFinished) counter.destroy();
  });
  res.once("finish", () => {
    if (
      res.statusCode === 200 &&
      counter.readableEnded &&
      !counter.errored &&
      (expected === undefined || expected === bytes)
    )
      void notify();
  });
  return counter;
}
@Controller("shares/:shareId/files")
export class FileController {
  constructor(
    private fileService: FileService,
    private auditLog: AuditLogService,
  ) {}

  @Post("upload-init")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async uploadInit(
    @Body()
    body: {
      id?: string;
      name: string;
      totalChunks: number;
    },
    @Param("shareId") shareId: string,
  ) {
    return await this.fileService.createPreSignedUploadUrls(
      shareId,
      body.name,
      body.totalChunks,
    );
  }

  @Post("upload-complete")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async uploadComplete(
    @Body()
    body: {
      id?: string;
      name: string;
      uploadId: string;
      parts: Array<{ ETag: string; PartNumber: number }>;
    },
    @Param("shareId") shareId: string,
  ) {
    return await this.fileService.completePreSignedUpload(
      shareId,
      body.id,
      body.name,
      body.uploadId,
      body.parts,
    );
  }

  @Post("upload-abort")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async uploadAbort(
    @Body()
    body: {
      name: string;
      uploadId: string;
    },
    @Param("shareId") shareId: string,
  ) {
    await this.fileService.abortPreSignedUpload(
      shareId,
      body.name,
      body.uploadId,
    );
  }

  @Post()
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async create(
    @Query()
    query: {
      id: string;
      name: string;
      chunkIndex: string;
      totalChunks: string;
      encrypted?: string;
    },
    @Body() body: string,
    @Param("shareId") shareId: string,
  ) {
    const { id, name, chunkIndex, totalChunks } = query;

    // Data can be empty if the file is empty
    return await this.fileService.create(
      body,
      {
        index: Number(chunkIndex),
        total: Number(totalChunks),
        ...(query.encrypted === "v1" ? { encrypted: true } : {}),
      },
      { id, name },
      shareId,
    );
  }

  // every request builds a zip of the whole share, so it gets a limit of its
  // own instead of the generous one of single files
  @Throttle({
    default: {
      limit: 10,
      ttl: 60 * 1000,
    },
  })
  @Get("zip")
  @UseGuards(FileSecurityGuard)
  async getZip(
    @Res({ passthrough: true }) res: Response,
    @Param("shareId") shareId: string,
    @Query("recipient") recipientId?: string,
  ) {
    const zipStream = await this.fileService.getZip(shareId);
    const length =
      zipStream instanceof ReadStream
        ? await stat(zipStream.path)
            .then((s) => s.size)
            .catch(() => undefined)
        : undefined;
    // a client that goes away early leaves the zip unread, it has to stop
    // building rather than run to the end with nobody listening
    res.on("close", () => {
      if (!res.writableFinished) zipStream.destroy();
    });

    res.set({
      "X-Accel-Buffering": "no",
      "Content-Type": "application/zip",
      "Content-Disposition": contentDisposition(`${shareId}.zip`),
    });

    const tracked = trackDownload(res, zipStream, length, () =>
      this.fileService.notifyRecipientDownload(
        shareId,
        `${shareId}.zip`,
        getValidRecipientId(recipientId),
      ),
    );

    this.auditLog.log("FILE_DOWNLOAD", {
      resourceId: shareId,
      resourceName: `${shareId}.zip`,
      metadata: { shareId, zip: true },
    });

    return new StreamableFile(tracked, { length });
  }

  // Hashing reads the whole file, so this is the one route here that must not
  // be cheap to call in a loop. Admins only, and a limit low enough that even
  // a logged in admin cannot turn it into disk load worth noticing. The
  // service caches the answer, so the honest cost is one read per file.
  @Throttle({
    default: {
      limit: 20,
      ttl: 60 * 1000,
    },
  })
  @Get(":fileId/hash")
  @UseGuards(JwtGuard, AdministratorGuard)
  async getFileHash(
    @Param("shareId") shareId: string,
    @Param("fileId") fileId: string,
  ) {
    return { sha256: await this.fileService.computeSha256(shareId, fileId) };
  }

  @Throttle({
    default: {
      limit: 1200,
      ttl: 60 * 1000,
    },
  })
  @Get(":fileId")
  @UseGuards(FileSecurityGuard)
  async getFile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param("shareId") shareId: string,
    @Param("fileId") fileId: string,
    @Query("download") download = "true",
    @Query("recipient") recipientId?: string,
  ) {
    const isDownload = download === "true";
    const storageProvider = await this.fileService.getStorageProvider(shareId);

    // a video seeks with many range requests, only the first one counts
    const range = req.headers.range;
    const audit = (resourceName: string, size?: number) => {
      if (range && !range.startsWith("bytes=0-")) return;
      this.auditLog.log(isDownload ? "FILE_DOWNLOAD" : "FILE_PREVIEW", {
        resourceId: fileId,
        resourceName,
        metadata: { shareId, size, storage: storageProvider },
      });
    };

    if (storageProvider === "S3") {
      const url = await this.fileService.getPreSignedDownloadUrl(
        shareId,
        fileId,
        isDownload,
      );
      const fileName = await this.fileService.getFileName(shareId, fileId);
      audit(fileName);
      // A redirect cannot confirm that S3 delivered the object.
      res.status(302).setHeader("Location", url);
      return;
    }

    const file = await this.fileService.get(shareId, fileId, req.headers.range);

    const totalSize = parseInt(file.metaData.size, 10);

    if (file.isRangeNotSatisfiable) {
      res.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE);
      res.set({
        "Content-Range": `bytes */${totalSize}`,
        "Accept-Ranges": "bytes",
      });
      return;
    }

    const mimeType =
      file.metaData.plainSize != null
        ? "application/octet-stream"
        : mime?.lookup?.(file.metaData.name) || "application/octet-stream";

    const isPassiveMedia =
      mimeType.startsWith("video/") ||
      mimeType.startsWith("audio/") ||
      (mimeType.startsWith("image/") && mimeType !== "image/svg+xml") ||
      mimeType === "text/plain";

    const headers: Record<string, string | number> = {
      "X-Accel-Buffering": "no",
      "Content-Type": mimeType,
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": contentDisposition(
        file.metaData.name,
        isDownload ? undefined : { type: "inline" },
      ),
    };

    if (file.metaData.plainSize != null)
      headers["Cache-Control"] = "private, no-store";
    if (file.range) {
      res.status(HttpStatus.PARTIAL_CONTENT);
      headers["Content-Range"] =
        `bytes ${file.range.start}-${file.range.end}/${totalSize}`;
      headers["Content-Length"] = file.range.end - file.range.start + 1;
    } else {
      headers["Content-Length"] = totalSize;
    }

    if (!isPassiveMedia) {
      headers["Content-Security-Policy"] = "sandbox";
    }

    res.set(headers);
    audit(file.metaData.name, totalSize);

    if (isDownload && !file.range) {
      return new StreamableFile(
        trackDownload(res, file.file, totalSize, () =>
          this.fileService.notifyRecipientDownload(
            shareId,
            file.metaData.name,
            getValidRecipientId(recipientId),
          ),
        ),
      );
    }

    return new StreamableFile(file.file);
  }

  @Delete(":fileId")
  @SkipThrottle()
  @UseGuards(IdValidation, CreateShareGuard, StrictShareOwnerGuard)
  async remove(
    @Param("fileId") fileId: string,
    @Param("shareId") shareId: string,
  ) {
    await this.fileService.remove(shareId, fileId);
  }
}
