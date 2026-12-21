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
