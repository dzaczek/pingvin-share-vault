import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { randomUUID, createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { DB_PATH } from "./setup";
import { SHARE_DIRECTORY } from "src/constants";
import { LocalFileService } from "src/file/local.service";
import { ClamScanService } from "src/clamscan/clamscan.service";
import { quarantine, purge, requireSender } from "src/file/encrypted";

jest.mock("src/constants", () => {
  const fs = jest.requireActual("node:fs");
  const path = jest.requireActual("node:path");
  return {
    ...jest.requireActual("src/constants"),
    SHARE_DIRECTORY: fs.mkdtempSync(
      path.join(jest.requireActual("node:os").tmpdir(), "vault-frames-"),
    ),
  };
});
const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: DB_PATH }),
});
const local = new LocalFileService(
  db as never,
  { get: (k: string) => (k === "share.chunkSize" ? 38 : 100000) } as never,
  { t: (k: string) => k } as never,
);
const userId = randomUUID();
const upload = async (creatorId = userId) => {
  const id = randomUUID(),
    file = randomUUID();
  const share = await db.share.create({
    data: { id, encrypted: true, creatorId, expiration: new Date(0) },
  });
  await mkdir(join(SHARE_DIRECTORY, id));
  const send = (index: number, text: string, encrypted = true) =>
    local.create(
      Buffer.concat([
        Buffer.alloc(28 + text.length, 1),
        Buffer.from(text),
      ]).toString("base64"),
      { index, total: 2, encrypted },
      { id: file, name: "report" },
      id,
    );
  return { id, file, share, send };
};
beforeAll(async () => {
  const user = await db.user.create({
    data: {
      id: userId,
      username: userId,
      email: userId + "@example.org",
      isActivated: true,
    },
  });
  expect(user.allowEncryptedShare).toBe(false);
  expect(() => requireSender(user)).toThrow();
  await db.user.update({
    where: { id: userId },
    data: { allowEncryptedShare: true },
  });
});
afterAll(async () => {
  for (const share of await db.share.findMany({ where: { creatorId: userId } }))
    await purge(share);
  await db.user.delete({ where: { id: userId } });
  await db.$disconnect();
  await rm(SHARE_DIRECTORY, { recursive: true, force: true });
});
function scanner(verdict: string) {
  const scan = new ClamScanService(
    { deleteAllFiles: (id: string) => local.deleteAllFiles(id) } as never,
    db as never,
  );
  const scanStream = jest.fn(async (stream: Readable) => {
    const chunks: Buffer[] = [];
    for await (const part of stream) chunks.push(part);
    expect(Buffer.concat(chunks).toString()).toBe("hello!");
    return { isInfected: verdict === "infected" };
  });
  Object.assign(scan, {
    getClamScan: async () => (verdict === "offline" ? null : { scanStream }),
  });
  return scan;
}
it("rejects unpaired writes and preserves offsets on retries", async () => {
  const { id, file, share, send } = await upload();
  await expect(send(0, "hello", false)).rejects.toThrow();
  await expect(send(0, "x")).rejects.toThrow();
  await send(0, "hello");
  await expect(send(0, "hello")).rejects.toThrow();
  await send(1, "!");
  await send(1, "!");
  expect(await readFile(join(quarantine(share), file), "utf8")).toBe("hello!");
  const stored = await readFile(join(SHARE_DIRECTORY, id, file));
  expect(stored.includes(Buffer.from("hello"))).toBe(false);
  expect(stored.subarray(4, 36)).toEqual(
    createHash("sha256").update("hello").digest(),
  );
  expect(stored.length).toBe(134);
  await scanner("offline").cleanEncrypted(true);
  expect(existsSync(quarantine(share))).toBe(false);
  expect(existsSync(join(SHARE_DIRECTORY, id))).toBe(false);
});
describe("encrypted quarantine budget", () => {
  const limits = (
    shareSizeLimit: string | null,
    storageQuotaLimit: string | null,
  ) =>
    db.user.update({
      where: { id: userId },
      data: { shareSizeLimit, storageQuotaLimit },
    });
  afterEach(async () => {
    await limits(null, null);
    await scanner("offline").cleanEncrypted(true);
  });

  it.each([
    ["134", null],
    [null, "134"],
  ])(
    "shares the budget across parallel uploads (%s, %s)",
    async (limit, quota) => {
      await limits(limit, quota);
      const uploads = [await upload(), await upload()];
      const results = await Promise.allSettled(
        uploads.map((u) => u.send(0, "hello")),
      );
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(results.find((r) => r.status === "rejected")).toMatchObject({
        reason: { status: 413 },
      });
      const winner = results.findIndex((r) => r.status === "fulfilled");
      expect(existsSync(quarantine(uploads[1 - winner].share))).toBe(false);
      await uploads[winner].send(1, "!");
      await expect(uploads[1 - winner].send(0, "hello")).rejects.toMatchObject({
        status: 413,
      });
      await scanner("offline").cleanEncrypted(true);
      await (await upload()).send(0, "hello");
    },
  );

  it("keeps quarantine budgets independent across accounts", async () => {
    await limits("69", "69");
    const id = randomUUID();
    await db.user.create({
      data: {
        id,
        username: id,
        email: id + "@example.org",
        isActivated: true,
        allowEncryptedShare: true,
        shareSizeLimit: "69",
        storageQuotaLimit: "69",
      },
    });
    try {
      await (await upload(id)).send(0, "hello");
      await (await upload()).send(0, "hello");
    } finally {
      await scanner("offline").cleanEncrypted(true);
      await db.user.delete({ where: { id } });
    }
  });

  it("rechecks quota and charges each completed file just once", async () => {
    const first = await upload();
    await first.send(0, "hello");
    await limits(null, "133");
    await expect(first.send(1, "!")).rejects.toMatchObject({ status: 413 });
    await limits(null, "203");
    await first.send(1, "!");
    const second = await upload();
    await second.send(0, "hello");
    await expect(second.send(1, "!")).rejects.toMatchObject({ status: 413 });
  });
});
it.each(["clean", "infected", "offline", "revoked"])(
  "processes a %s verdict before publication",
  async (verdict) => {
    const { id, share, send } = await upload();
    await send(0, "hello");
    await send(1, "!");
    const locked = await db.share.update({
      where: { id },
      data: { uploadLocked: true },
      include: { files: true },
    });
    try {
      if (verdict === "revoked")
        await db.user.update({
          where: { id: userId },
          data: { allowEncryptedShare: false },
        });
      await scanner(verdict).scanEncrypted(locked);
      const result = await db.share.findUnique({ where: { id } });
      expect(existsSync(quarantine(share))).toBe(false);
      if (verdict === "clean") expect(result?.scanStatus).toBe("CLEAN");
      else {
        // the sender can still ask why, until the sweep removes the row
        expect(result?.scanStatus).toBe(
          verdict === "infected" ? "INFECTED" : "FAILED",
        );
        expect(await db.file.count({ where: { shareId: id } })).toBe(0);
        await scanner("offline").cleanEncrypted(false);
        expect(await db.share.findUnique({ where: { id } })).toBeNull();
      }
      expect(existsSync(join(SHARE_DIRECTORY, id))).toBe(verdict === "clean");
    } finally {
      await db.user.update({
        where: { id: userId },
        data: { allowEncryptedShare: true },
      });
    }
  },
);

// clamd has no verdict for an empty stream, clamscan reports null for it
it.each(["clean", "infected"])(
  "publishes an empty file only next to %s files",
  async (verdict) => {
    const { id, share, send } = await upload();
    await send(0, "hello");
    await send(1, "!");
    await local.create(
      Buffer.alloc(28, 1).toString("base64"),
      { index: 0, total: 1, encrypted: true },
      { id: randomUUID(), name: "empty" },
      id,
    );
    const locked = await db.share.update({
      where: { id },
      data: { uploadLocked: true },
      include: { files: true },
    });
    expect(locked.files.map((f) => f.plainSize).sort()).toEqual(["0", "6"]);
    await scanner(verdict).scanEncrypted(locked);
    const result = await db.share.findUnique({ where: { id } });
    expect(result?.scanStatus).toBe(verdict === "clean" ? "CLEAN" : "INFECTED");
    expect(existsSync(quarantine(share))).toBe(false);
  },
);
