import { generatePassword } from "./generatePassword";
it("includes all four character groups", () => {
  const value = generatePassword();
  expect(value).toHaveLength(20);
  for (const pattern of [/[a-z]/, /[A-Z]/, /[0-9]/, /[!@#$%^&*]/])
    expect(value).toMatch(pattern);
});
