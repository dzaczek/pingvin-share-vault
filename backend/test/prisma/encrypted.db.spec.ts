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
const upload = async () => {
  const id = randomUUID(),
    file = randomUUID();
  const share = await db.share.create({
    data: { id, encrypted: true, creatorId: userId, expiration: new Date(0) },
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
      else expect(result).toBeNull();
      expect(existsSync(join(SHARE_DIRECTORY, id))).toBe(verdict === "clean");
    } finally {
      await db.user.update({
        where: { id: userId },
        data: { allowEncryptedShare: true },
      });
    }
  },
);
