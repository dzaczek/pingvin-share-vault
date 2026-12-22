import { JwtService } from "@nestjs/jwt";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { generate, generateSecret } from "otplib";
import { AuthService } from "../../src/auth/auth.service";
import { AuthTotpService } from "../../src/auth/authTotp.service";
import { DB_URL } from "./setup";

// Someone who already has the password can start sign ins at will, from as
// many addresses as they like, so the limits here belong to the account.

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: DB_URL }),
});
const unused = {} as any;
const config = {
  get: (key: string) =>
    ({
      "security.sessionDuration": { value: 1, unit: "days" },
      "internal.jwtSecret": "test-secret",
    })[key],
} as any;
const i18n = { t: (key: string) => key } as any;
const log = { log: () => undefined } as any;
const auth = new AuthService(
  db as any,
  new JwtService(),
  config,
  unused,
  unused,
  unused,
  unused,
  i18n,
  log,
);
const totp = new AuthTotpService(db as any, config, auth, i18n, log);

const makeUser = async () => {
  const n = `totp-${Math.random().toString(36).slice(2, 10)}`;
  const secret = generateSecret();
  const user = await db.user.create({
    data: {
      username: n,
      email: `${n}@example.invalid`,
      totpSecret: secret,
      totpEnabled: true,
      totpVerified: true,
    },
  });
  const attempt = async (code: string) =>
    totp.signInTotp({
      loginToken: await auth.createLoginToken(user.id),
      totp: code,
    });
  const code = () => generate({ secret });
  const wrong = async () =>
    ((Number(await code()) + 1) % 1e6).toString().padStart(6, "0");
  return { user, attempt, code, wrong };
};

afterAll(() => db.$disconnect());

it("takes a code once, not again in a new sign in", async () => {
  const { attempt, code } = await makeUser();
  const current = await code();
  await expect(attempt(current)).resolves.toHaveProperty("accessToken");
  await expect(attempt(current)).rejects.toMatchObject({ status: 400 });
});

it("opens one session for a code sent several times at once", async () => {
  const { user, code } = await makeUser();
  const loginToken = await auth.createLoginToken(user.id);
  const current = await code();
  await Promise.allSettled(
    Array.from({ length: 5 }, () =>
      totp.signInTotp({ loginToken, totp: current }),
    ),
  );
  expect(await db.refreshToken.count({ where: { userId: user.id } })).toBe(1);
});

it("stops guessing across sign ins, also when sent at once", async () => {
  const { user, attempt, code, wrong } = await makeUser();
  const bad = await wrong();
  const loginToken = await auth.createLoginToken(user.id);
  const results = await Promise.allSettled(
    Array.from({ length: 15 }, () =>
      totp.signInTotp({ loginToken, totp: bad }),
    ),
  );
  const statuses = results.map((r: any) => r.reason?.status);
  // all are counted before any is checked, so a burst may lose even the ten
  expect(statuses.filter((s) => s === 400).length).toBeLessThanOrEqual(10);
  expect(statuses.every((s) => s === 400 || s === 429)).toBe(true);
  // a fresh login token does not start over, not even with the right code
  await expect(attempt(await code())).rejects.toMatchObject({ status: 429 });

  // another account is not affected, and this one gets in again later
  const other = await makeUser();
  await expect(other.attempt(await other.code())).resolves.toBeDefined();
  await db.loginToken.updateMany({
    where: { userId: user.id },
    data: { createdAt: new Date(Date.now() - 16 * 60 * 1000) },
  });
  await expect(attempt(await code())).resolves.toBeDefined();
});

it("does not count codes that were right", async () => {
  const { user, attempt, code, wrong } = await makeUser();
  for (let n = 0; n < 9; n++)
    await attempt(await wrong()).catch(() => undefined);
  await attempt(await code());
  await db.user.update({
    where: { id: user.id },
    data: { totpLastStep: null } as any,
  });
  await expect(attempt(await code())).resolves.toBeDefined();
});

it("still checks ten codes sent one after the other", async () => {
  const { attempt, wrong } = await makeUser();
  const bad = await wrong();
  for (let n = 0; n < 10; n++)
    await expect(attempt(bad)).rejects.toMatchObject({ status: 400 });
  await expect(attempt(bad)).rejects.toMatchObject({ status: 429 });
});
