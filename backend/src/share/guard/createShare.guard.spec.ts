import { ExecutionContext } from "@nestjs/common";
import { JwtGuard } from "src/auth/guard/jwt.guard";
import { CreateShareGuard } from "./createShare.guard";

afterEach(() => {
  jest.restoreAllMocks();
});

it.each([
  { session: true, token: undefined, valid: false, allowed: true },
  { session: false, token: undefined, valid: false, allowed: false },
  { session: false, token: "expired", valid: false, allowed: false },
  { session: false, token: "active", valid: true, allowed: true },
])(
  "checks upload permission for %j",
  async ({ session, token, valid, allowed }) => {
    jest.spyOn(JwtGuard.prototype, "canActivate").mockResolvedValue(session);
    const isValid = jest.fn().mockResolvedValue(valid);
    const guard = new CreateShareGuard({} as never, { isValid } as never);
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ cookies: { reverse_share_token: token } }),
      }),
    } as unknown as ExecutionContext;
    expect(await guard.canActivate(context)).toBe(allowed);
    if (!session && token) expect(isValid).toHaveBeenCalledWith(token);
    else expect(isValid).not.toHaveBeenCalled();
  },
);
