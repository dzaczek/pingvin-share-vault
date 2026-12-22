import { ExecutionContext } from "@nestjs/common";
import { AdministratorGuard } from "./isAdmin.guard";

it.each([
  { role: "guest", user: undefined, allowed: false },
  { role: "member", user: { isAdmin: false }, allowed: false },
  { role: "administrator", user: { isAdmin: true }, allowed: true },
])("checks the authenticated role for a $role", ({ user, allowed }) => {
  const context = {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
  expect(new AdministratorGuard().canActivate(context)).toBe(allowed);
});
