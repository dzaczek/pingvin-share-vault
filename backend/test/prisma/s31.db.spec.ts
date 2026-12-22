import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { Section31Service } from "src/s31/section31.service";
import { Policy } from "src/s31/tricorder";
import { DB_PATH } from "./setup";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: DB_PATH }),
});
const address = "192.0.2.45";
async function start() {
  const section = new Section31Service(db as any);
  await section.onModuleInit();
  return section;
}
afterAll(() => db.$disconnect());
beforeEach(async () => {
  await db.s31Event.deleteMany();
  await db.s31Policy.deleteMany();
});
it("defaults to monitoring, even at 100 points", async () => {
  const service = await start();
  for (const user of ["a", "b", "c", "d", "e"])
    await service.failed(address, user);
  expect(service.denied(address)).toBe(false);
  const result = await service.snapshot();
  expect(result.events[0].score).toBe(100);
  expect(result.bans).toHaveLength(0);
});
it("preserves bans across restarts, isolates addresses and lifts permanently", async () => {
  const service = await start();
  await service.save({ ...new Policy(), mode: "protect", threshold: 3 });
  for (const user of ["One", "one", "two"]) await service.failed(address, user);
  expect(service.denied(address)).toBe(false);
  await service.failed(address, "three");
  const restarted = await start();
  expect(restarted.denied(address)).toBe(true);
  expect(restarted.denied("192.0.2.46")).toBe(false);
  await restarted.lift(address);
  expect((await start()).denied(address)).toBe(false);
});
it("expires stale events and escalates after expiry", async () => {
  const service = await start();
  await service.save({ ...new Policy(), mode: "protect", threshold: 3 });
  await db.s31Event.create({
    data: {
      address,
      score: 100,
      reason: "odo",
      until: new Date(Date.now() - 10000),
    },
  });
  await db.s31Event.create({
    data: {
      address,
      score: 5,
      reason: "odo",
      at: new Date(Date.now() - 15 * 86400000),
    },
  });
  const restarted = await start();
  await restarted.prune();
  expect((await restarted.snapshot()).events).toHaveLength(1);
  for (const user of ["one", "two", "three"])
    await restarted.failed(address, user);
  expect(
    (await restarted.snapshot()).bans[0].until - Date.now(),
  ).toBeGreaterThan(23 * 3600000);
});

describe("dry run", () => {
  const attack = async (service: Section31Service) => {
    for (const user of ["a", "b", "c", "d", "e"])
      await service.failed(address, user);
  };
  it("pretends to ban, says so and blocks nobody", async () => {
    const service = await start();
    expect(service.wouldDeny(address)).toBe(false);
    await attack(service);
    expect(service.wouldDeny(address)).toBe(true);
    expect(service.wouldDeny("192.0.2.46")).toBe(false);
    expect(service.denied(address)).toBe(false);
    await service.rehearse(address, "refusedKnown");
    await service.rehearse(address, "refusedWrong");
    await service.rehearse("192.0.2.46", "refusedWrong");
    const { rehearsal, bans } = await service.snapshot();
    expect(bans).toHaveLength(0);
    expect(rehearsal).toMatchObject({
      bans: 1,
      refusedKnown: 1,
      refusedNew: 0,
      refusedWrong: 2,
    });
    expect(rehearsal.addresses[0]).toMatchObject({
      address,
      bans: 1,
      signals: ["odo"],
      refusedKnown: 1,
    });
  });
  it("survives a restart but never becomes a real ban", async () => {
    await attack(await start());
    const service = await start();
    expect(service.wouldDeny(address)).toBe(true);
    await service.save({ ...new Policy(), mode: "protect" });
    expect(service.denied(address)).toBe(false);
    expect((await start()).denied(address)).toBe(false);
  });
  it("only knows a browser by an earlier sign-in to the same account", async () => {
    const service = await start();
    const device = "ab".repeat(16);
    const [one, two] = await Promise.all(
      ["dry_one", "dry_two"].map((username) =>
        db.user.create({
          data: { username, email: username + "@example.org" },
        }),
      ),
    );
    const entry = await db.auditLog.create({
      data: {
        userId: one.id,
        deviceId: device,
        ipAddress: address,
        userAgent: "",
        action: "AUTH_LOGIN_SUCCESS",
      },
    });
    const later = new Date(Date.now() + 1000);
    const known = (login: object, id = device, before = later) =>
      service.knownBrowser(login, id, before);
    try {
      expect(await known({ username: "dry_one" })).toBe(true);
      expect(await known({ email: "Dry_One@example.org" })).toBe(true);
      expect(await known({ username: "dry_two" })).toBe(false);
      expect(await known({ username: "dry_one" }, "cd".repeat(16))).toBe(false);
      expect(await known({ username: "dry_one" }, device, new Date(0))).toBe(
        false,
      );
    } finally {
      await db.auditLog.delete({ where: { id: entry.id } });
      await db.user.deleteMany({ where: { id: { in: [one.id, two.id] } } });
    }
  });
});
