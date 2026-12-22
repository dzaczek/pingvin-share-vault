import * as argon from "argon2";
import { AuthService } from "./auth.service";

jest.mock("argon2", () => {
  const actual = jest.requireActual("argon2");
  return { ...actual, verify: jest.fn(actual.verify) };
});

// Checking a password takes far longer than looking up a name. Skipping it
// for a name nobody has told a stranger which accounts exist.
const unused = {} as any;
const signIn = async (user: object | null) => {
  const service = new AuthService(
    { user: { findFirst: async () => user } } as any,
    unused,
    { get: () => false } as any,
    unused,
    unused,
    unused,
    unused,
    { t: (key: string) => key } as any,
    { log: () => undefined } as any,
  );
  await expect(
    service.signIn({ username: "a", password: "guess" } as any, "127.0.0.1"),
  ).rejects.toMatchObject({ status: 401 });
};

beforeEach(() => jest.mocked(argon.verify).mockClear());

it.each([
  ["an unknown account", null],
  ["an account without a password", { id: "1", password: null }],
])("does the same work for %s", async (_, user) => {
  await signIn(user);
  expect(argon.verify).toHaveBeenCalledTimes(1);
  const [hash] = jest.mocked(argon.verify).mock.calls[0];
  // same cost as the hashes real passwords get
  const cost = (h: string) => h.split("$").slice(1, 4).join("$");
  expect(cost(hash)).toBe(cost(await argon.hash("x")));
});
