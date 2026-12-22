import { Cron } from "@nestjs/schedule";
import { Share, File as StoredFile } from "@prisma/client";
import { quarantine, purge, exclusive } from "../file/encrypted";
import { Injectable, Logger } from "@nestjs/common";
import * as NodeClam from "clamscan";
import * as fs from "fs";
import { connect } from "net";
import * as path from "path";
import { Readable } from "stream";
import { FileService } from "src/file/file.service";
import { PrismaService } from "src/prisma/prisma.service";
import { CLAMAV_HOST, CLAMAV_PORT, SHARE_DIRECTORY } from "../constants";

const clamscanConfig = {
  clamdscan: {
    host: CLAMAV_HOST,
    port: CLAMAV_PORT,
    localFallback: false,
    // clamscan's own default (20s) is too short once share.maxSize allows
    // files in the hundreds of MB, the socket just times out mid-stream
    timeout: 300_000,
  },
  preference: "clamdscan",
};
const RETRY_INTERVAL_MS = 60_000;
const SCAN_RETRY_ATTEMPTS = 3;
const SCAN_RETRY_DELAY_MS = 3_000;

@Injectable()
export class ClamScanService {
  private readonly logger = new Logger(ClamScanService.name);

  constructor(
    private fileService: FileService,
    private prisma: PrismaService,
  ) {}

  private clamScan: Promise<NodeClam | null> | null = null;
  private lastInitAttempt = 0;

  // ClamAV might not be reachable yet (or anymore) when this runs, so retry
  // on a cooldown instead of caching a failed connection forever. The promise
  // itself is cached so concurrent scans share one init instead of skipping.
  private getClamScan(): Promise<NodeClam | null> {
    if (this.clamScan) return this.clamScan;

    const now = Date.now();
    if (now - this.lastInitAttempt < RETRY_INTERVAL_MS)
      return Promise.resolve(null);
    this.lastInitAttempt = now;

    this.clamScan = new NodeClam()
      .init(clamscanConfig)
      .then((res) => {
        this.logger.log("ClamAV is active");
        return res;
      })
      .catch(() => {
        this.logger.log("ClamAV is not active");
        this.clamScan = null;
        return null;
      });

    return this.clamScan;
  }

  // Asks clamd directly, so an outage shows before anyone uploads a file.
  async available(): Promise<boolean> {
    const alive = await new Promise<boolean>((resolve) => {
      const socket = connect({ host: CLAMAV_HOST, port: CLAMAV_PORT });
      const finish = (answer: boolean) => {
        socket.destroy();
        resolve(answer);
      };
      socket.setTimeout(3000, () => finish(false));
      socket.once("error", () => finish(false));
      socket.once("close", () => finish(false));
      socket.once("connect", () => socket.write("zPING\0"));
      socket.once("data", (data) => finish(data.toString().startsWith("PONG")));
    });
    // it may have just come back, do not sit out the cooldown
    if (alive && !this.clamScan) this.lastInitAttempt = 0;
    return alive;
  }

  // scanStream() can fail mid-scan if ClamAV restarts, retry a few times
  // before giving up so a short restart doesn't get treated as "file is clean".
  // getStream is called fresh on every attempt since a consumed stream can't
  // be re-read.
  private async scanFile(
    clamScan: NodeClam,
    getStream: () => Readable | Promise<Readable>,
  ): Promise<{ isInfected: boolean; failed: boolean }> {
    for (let attempt = 1; attempt <= SCAN_RETRY_ATTEMPTS; attempt++) {
      try {
        const result = await clamScan.scanStream(await getStream());
        // null means clamav was unable to scan, treat it like a failed attempt
        if (typeof result?.isInfected === "boolean")
          return { isInfected: result.isInfected, failed: false };
      } catch {
        // fall through to the retry below
      }
      if (attempt < SCAN_RETRY_ATTEMPTS)
        await new Promise((r) => setTimeout(r, SCAN_RETRY_DELAY_MS));
    }
    return { isInfected: false, failed: true };
  }

  // Only an explicit clean verdict for every clear copy may publish a share.
  async scanEncrypted(share: Share & { files: StoredFile[] }) {
    const identity = {
      id: share.id,
      createdAt: share.createdAt,
      encrypted: true,
      scanStatus: "PENDING",
      uploadLocked: true,
    };
    let status = "FAILED";
    try {
      const scanner = await this.getClamScan();
      if (!scanner || !share.files.length) throw new Error();
      const names = await fs.promises.readdir(quarantine(share));
      if (names.length !== share.files.length) throw new Error();
      for (const file of share.files) {
        const source = path.join(quarantine(share), file.id);
        if (
          !names.includes(file.id) ||
          String((await fs.promises.stat(source)).size) !== file.plainSize
        )
          throw new Error();
        // clamd gives no verdict for an empty stream, and there is nothing
        // in it to scan
        if (file.plainSize === "0") continue;
        const result = await this.scanFile(scanner, () =>
          fs.createReadStream(source),
        );
        if (result.isInfected) status = "INFECTED";
        if (result.failed || result.isInfected) throw new Error();
      }
      await purge(share);
      const published = await this.prisma.share.updateMany({
        where: {
          ...identity,
          blockedAt: null,
          removedReason: null,
          creator: {
            isActivated: true,
            allowShare: true,
            allowEncryptedShare: true,
          },
        },
        data: { scanStatus: "CLEAN" },
      });
      if (published.count === 1) return;
    } catch {
      this.logger.warn("Encrypted share not published: " + status);
    }
    try {
      const changed = await this.prisma.share.updateMany({
        where: identity,
        data: { scanStatus: status },
      });
      // the row stays until the next sweep, so the sender can learn why
      if (changed.count) await this.discardEncrypted(share, true);
      else await purge(share);
    } catch {
      this.logger.error("Encrypted cleanup pending retry");
    }
  }

  private async discardEncrypted(share: Share, keepVerdict = false) {
    await purge(share);
    await this.fileService.deleteAllFiles(share.id, share.createdAt);
    if (keepVerdict) {
      await this.prisma.file.deleteMany({
        where: { shareId: share.id, share: { createdAt: share.createdAt } },
      });
      return;
    }
    await this.prisma.share.deleteMany({
      where: {
        id: share.id,
        createdAt: share.createdAt,
        encrypted: true,
        scanStatus: { not: "CLEAN" },
      },
    });
  }

  // This storage backend runs one application process per volume. An
  // interrupted paired upload cannot be resumed without its browser key.
  async onApplicationBootstrap() {
    await this.cleanEncrypted(true);
  }

  @Cron("*/10 * * * *", { waitForCompletion: true })
  async sweepEncrypted() {
    await this.cleanEncrypted(false);
  }

  async cleanEncrypted(startup: boolean) {
    const stale = new Date(Date.now() - 3600000);
    const pending = await this.prisma.share.findMany({
      where: { encrypted: true, scanStatus: { not: "CLEAN" } },
    });
    for (const share of pending) {
      if (
        !startup &&
        share.scanStatus === "PENDING" &&
        (share.uploadLocked || (share.updatedAt ?? share.createdAt) > stale)
      )
        continue;
      try {
        await exclusive(share.id, async () => {
          const claimed = await this.prisma.share.updateMany({
            where: {
              id: share.id,
              createdAt: share.createdAt,
              updatedAt: share.updatedAt,
              uploadLocked: share.uploadLocked,
              scanStatus: share.scanStatus,
              encrypted: true,
            },
            data: { uploadLocked: true, scanStatus: "FAILED" },
          });
          if (claimed.count) await this.discardEncrypted(share);
        });
      } catch {
        this.logger.warn("Encrypted cleanup pending retry");
      }
    }
  }

  async check(shareId: string): Promise<{
    infectedFiles: { id: string; name: string }[];
    scanFailed: boolean;
  }> {
    const shareRoot = path.resolve(SHARE_DIRECTORY);
    const shareDir = path.resolve(shareRoot, shareId);
    if (!shareDir.startsWith(shareRoot + path.sep)) {
      this.logger.error(
        `Refusing to scan outside the share directory: ${shareId}`,
      );
      return { infectedFiles: [], scanFailed: true };
    }

    const clamScan = await this.getClamScan();

    if (!clamScan) {
      return { infectedFiles: [], scanFailed: true };
    }

    let scanFailed = false;
    const infectedFiles = [];

    const share = await this.prisma.share.findUnique({
      where: { id: shareId },
      select: { storageProvider: true },
    });
    const storageProvider = share?.storageProvider || "LOCAL";

    if (storageProvider === "S3") {
      const files = await this.prisma.file.findMany({
        where: { shareId },
        select: { id: true, name: true },
      });

      for (const f of files) {
        try {
          const { isInfected, failed } = await this.scanFile(
            clamScan,
            async () => {
              const fileObj = await this.fileService.get(shareId, f.id);
              return fileObj.file as Readable;
            },
          );

          if (failed) {
            scanFailed = true;
            this.logger.error(
              `ClamAV scan could not complete for file ${f.id} (${f.name}) in share ${shareId} after ${SCAN_RETRY_ATTEMPTS} attempts, file was not confirmed clean`,
            );
          }

          if (isInfected) infectedFiles.push({ id: f.id, name: f.name });
        } catch (err: any) {
          scanFailed = true;
          this.logger.warn(
            `ClamAV scan failed for S3 file ${f.name} (${f.id}) in share ${shareId}: ${err?.message || "unknown error"}`,
          );
        }
      }

      this.logger.log(
        `ClamAV scan completed for S3 share ${shareId}: ${infectedFiles.length} infected file(s) found`,
      );
      return { infectedFiles, scanFailed };
    }

    // Local Storage Provider
    let files: string[] = [];
    try {
      files = (await fs.promises.readdir(shareDir)).filter(
        (file) => !file.startsWith("archive.zip"),
      );
    } catch (e) {
      // Nothing on disk for this share, which is what an empty one looks like
      void e;
      return { infectedFiles: [], scanFailed: false };
    }

    // One query for the whole share rather than one per file, the way the s3
    // branch above already does it. Only the name is needed, and only so an
    // infected file can be reported by something a person recognises.
    const namesById = new Map(
      (
        await this.prisma.file.findMany({
          where: { shareId },
          select: { id: true, name: true },
        })
      ).map((file) => [file.id, file.name]),
    );

    for (const fileId of files) {
      const filePath = path.join(shareDir, fileId);
      // a file on disk with no row is still scanned, reported by its id
      const fileName = namesById.get(fileId) || fileId;

      try {
        const { isInfected, failed } = await this.scanFile(clamScan, () =>
          fs.createReadStream(filePath),
        );

        if (failed) {
          scanFailed = true;
          this.logger.error(
            `ClamAV scan could not complete for file ${fileId} (${fileName}) in share ${shareId} after ${SCAN_RETRY_ATTEMPTS} attempts, file was not confirmed clean`,
          );
        }

        if (isInfected) {
          infectedFiles.push({ id: fileId, name: fileName });
        }
      } catch (err: any) {
        scanFailed = true;
        this.logger.warn(
          `ClamAV scan failed for local file ${fileId} in share ${shareId}: ${err?.message || "unknown error"}`,
        );
      }
    }

    this.logger.log(
      `ClamAV scan completed for local share ${shareId}: ${infectedFiles.length} infected file(s) found`,
    );
    return { infectedFiles, scanFailed };
  }

  async checkAndRemove(shareId: string) {
    // Background scans may finish after a share was deleted or its ID reused.
    try {
      const share = await this.prisma.share.findUnique({
        where: { id: shareId },
        select: { id: true, createdAt: true },
      });
      if (!share) return;

      const result = await this.check(shareId).catch((error: unknown) => {
        this.logger.error(`ClamAV scan failed for share ${shareId}`, error);
        return { infectedFiles: [], scanFailed: true };
      });

      if (!result.infectedFiles.length) {
        await this.prisma.share.updateMany({
          where: { ...share, removedReason: null },
          data: { scanStatus: result.scanFailed ? "FAILED" : "CLEAN" },
        });
        return;
      }

      // Deny access even when storage is unavailable or only some objects
      // can be deleted. Keep file metadata for cleanup until deletion succeeds.
      const { count } = await this.prisma.share.updateMany({
        where: share,
        data: {
          scanStatus: "INFECTED",
          removedReason:
            "This share is unavailable because malware was detected.",
        },
      });
      if (!count) return;
      await this.fileService.deleteAllFiles(shareId, share.createdAt);
      await this.prisma.file.deleteMany({
        where: { shareId, share: { createdAt: share.createdAt } },
      });
      this.logger.warn(`Removed files from infected share ${shareId}`);
    } catch (error) {
      this.logger.error(
        `Could not process ClamAV result for share ${shareId}`,
        error,
      );
    }
  }
}
