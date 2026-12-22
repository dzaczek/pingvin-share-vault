import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { SHARE_DIRECTORY } from "src/constants";
import { FileService } from "src/file/file.service";
import { LocalFileService } from "src/file/local.service";
import { DB_URL } from "./setup";

jest.mock("src/constants", () => {
  const fs = jest.requireActual("node:fs");
  const path = jest.requireActual("node:path");
  return {
    ...jest.requireActual("src/constants"),
    SHARE_DIRECTORY: fs.mkdtempSync(
      path.join(jest.requireActual("node:os").tmpdir(), "vault-limit-"),
    ),
  };
});

// Files sent at the same time each read the share before the others were
// stored, so all of them fit. Someone holding an upload link could store many
// times the limit that way.

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: DB_URL }),
});
const config = {
  get: (key: string) =>
    ({ "share.maxSize": 1000, "share.chunkSize": 5000 })[key] ?? "",
} as any;
const i18n = { t: (key: string) => key } as any;
const files = (s3: object = {}) =>
  new FileService(
    db as any,
    new LocalFileService(db as any, config, i18n),
    s3 as any,
    config,
    {} as any,
    i18n,
    {} as any,
    { log: () => undefined } as any,
  );
const makeShare = async (storageProvider: string) => {
  const id = randomUUID();
  await db.share.create({
    data: { id, storageProvider, expiration: new Date(0) },
  });
  await mkdir(join(SHARE_DIRECTORY, id));
  return id;
};
const accepted = (results: PromiseSettledResult<unknown>[]) =>
  results.filter((r) => r.status === "fulfilled").length;

afterAll(async () => {
  await db.$disconnect();
  await rm(SHARE_DIRECTORY, { recursive: true, force: true });
});

it("holds the share limit when files arrive at the same time", async () => {
  const id = await makeShare("LOCAL");
  const service = files();
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, (_, n) =>
      service.create(
        Buffer.alloc(400).toString("base64"),
        { index: 0, total: 1 },
        { id: randomUUID(), name: `f${n}` },
        id,
      ),
    ),
  );
  expect(accepted(results)).toBe(2);
  expect(await db.file.count({ where: { shareId: id } })).toBe(2);
});

it("finishes direct S3 uploads of one share one at a time", async () => {
  const id = await makeShare("S3");
  let running = 0;
  let most = 0;
  const service = files({
    completePreSignedUpload: async (_: string, fileId: string) => {
      most = Math.max(most, ++running);
      await new Promise((done) => setTimeout(done, 10));
      running--;
      return { id: fileId };
    },
  });
  await Promise.all(
    ["a", "b", "c"].map((name) =>
      service.completePreSignedUpload(id, randomUUID(), name, "u", []),
    ),
  );
  expect(most).toBe(1);
});
