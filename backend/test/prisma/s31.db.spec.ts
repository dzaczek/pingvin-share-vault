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
