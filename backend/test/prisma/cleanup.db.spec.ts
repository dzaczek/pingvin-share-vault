import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { JobsService } from "../../src/jobs/jobs.service";
import { ReverseShareService } from "../../src/reverseShare/reverseShare.service";
import { DB_PATH } from "./setup";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: DB_PATH }),
});
const links = new ReverseShareService(
  {} as never,
  db as never,
  {} as never,
  {} as never,
);
afterAll(async () => {
  await db.$disconnect();
});

async function fixture() {
  const username = randomUUID();
  const user = await db.user.create({
    data: {
      username,
      email: username + "@example.invalid",
      isActivated: false,
      createdAt: new Date(Date.now() - 172800000),
    },
  });
  const link = await db.reverseShare.create({
    data: {
      creatorId: user.id,
      shareExpiration: new Date(Date.now() + 86400000),
      maxShareSize: "10000",
      sendEmailNotification: false,
      remainingUses: 1,
    },
  });
  const fileShare = await db.share.create({
    data: { reverseShareId: link.id, expiration: new Date(0) },
  });
  return { user, link, fileShare };
}

it("rolls back expiration and detachment when reverse link deletion fails", async () => {
  const { user, link, fileShare } = await fixture();
  try {
    await db.$executeRawUnsafe(
      "CREATE TRIGGER refuse_link_delete BEFORE DELETE ON ReverseShare BEGIN SELECT RAISE(ABORT, 'test failure'); END",
    );
    await expect(links.remove(link.id)).rejects.toThrow();
    expect(
      await db.share.findUnique({ where: { id: fileShare.id } }),
    ).toMatchObject({ expiration: new Date(0), reverseShareId: link.id });
  } finally {
    await db.$executeRawUnsafe("DROP TRIGGER IF EXISTS refuse_link_delete");
    await db.user.delete({ where: { id: user.id } });
  }
});

it("protects blocked guest uploads and cleans their files once unblocked", async () => {
  const { user, fileShare } = await fixture();
  const deleteAllFiles = jest.fn();
  const jobs = new JobsService(
    db as never,
    links,
    { deleteAllFiles } as never,
    {} as never,
  );
  await db.share.update({
    where: { id: fileShare.id },
    data: { blockedAt: new Date() },
  });
  await jobs.deleteUnactivatedUsers();
  expect(deleteAllFiles).not.toHaveBeenCalledWith(fileShare.id);
  expect(await db.user.findUnique({ where: { id: user.id } })).not.toBeNull();
  await db.share.update({
    where: { id: fileShare.id },
    data: { blockedAt: null },
  });
  await jobs.deleteUnactivatedUsers();
  expect(deleteAllFiles).toHaveBeenCalledWith(fileShare.id);
  expect(await db.user.findUnique({ where: { id: user.id } })).toBeNull();
});
