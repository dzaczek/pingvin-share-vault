import { ExecutionContext, NotFoundException } from "@nestjs/common";
import { FileSecurityGuard } from "./fileSecurity.guard";

it.each([{}, { share_s1_token: "existing" }])(
  "denies removed files while physical cleanup is pending",
  async (cookies) => {
    const guard = new FileSecurityGuard(
      {} as never,
      {
        share: { findUnique: async () => ({ removedReason: "removed" }) },
      } as never,
      { get: () => true } as never,
      { t: (key: string) => key } as never,
    );
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ params: { shareId: "s1" }, cookies }),
      }),
    } as unknown as ExecutionContext;
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  },
);

describe("blocked file access", () => {
  it.each([
    { role: "guest", user: undefined, allowed: false },
    { role: "owner", user: { id: "owner", isAdmin: false }, allowed: false },
    {
      role: "administrator",
      user: { id: "admin", isAdmin: true },
      allowed: true,
    },
  ])(
    "enforces the investigation policy for a $role with an existing token",
    async ({ user, allowed }) => {
      class Guard extends FileSecurityGuard {
        protected async authenticateUser() {
          return user as import("@prisma/client").User | undefined;
        }
      }
      const guard = new Guard(
        {} as never,
        {
          share: {
            findUnique: async () => ({
              creatorId: "owner",
              blockedAt: new Date(),
            }),
          },
        } as never,
        { get: () => false } as never,
        { t: (key: string) => key } as never,
      );
      const context = {
        switchToHttp: () => ({
          getRequest: () => ({
            params: { shareId: "s1" },
            cookies: { share_s1_token: "existing" },
          }),
        }),
      } as unknown as ExecutionContext;
      const result = guard.canActivate(context);
      if (allowed) await expect(result).resolves.toBe(true);
      else await expect(result).rejects.toBeInstanceOf(NotFoundException);
    },
  );
});

it.each([
  ["PENDING", "file", "true"],
  ["FAILED", "file", "true"],
  ["INFECTED", "file", "true"],
  ["CLEAN", undefined, "true"],
  ["CLEAN", "file", "false"],
])(
  "prevents encrypted downloads outside clean single-file mode (%s, %s, %s)",
  async (scanStatus, fileId, download) => {
    const guard = new FileSecurityGuard(
      {} as never,
      {
        share: {
          findUnique: async () => ({
            encrypted: true,
            uploadLocked: true,
            scanStatus,
          }),
        },
      } as never,
      { get: () => true } as never,
      {} as never,
    );
    const request = {
      params: { shareId: "s1", fileId },
      cookies: { share_s1_token: "existing" },
      query: { download },
    };
    await expect(
      guard.canActivate({
        switchToHttp: () => ({ getRequest: () => request }),
      } as ExecutionContext),
    ).rejects.toBeInstanceOf(NotFoundException);
  },
);
