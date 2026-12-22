import { checkCapacity, exclusive, frame, requireSender } from "./encrypted";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";

jest.mock("node:fs/promises", () => ({
  ...jest.requireActual("node:fs/promises"),
  mkdir: jest.fn(),
  stat: jest.fn(async () => ({ dev: 1 })),
  statfs: jest.fn(async () => ({ bavail: 200, bsize: 1 })),
}));
it("checks capacity for both copies and frame overhead on a shared volume", async () => {
  await expect(checkCapacity(100, 10000)).rejects.toBeInstanceOf(
    BadRequestException,
  );
  await expect(checkCapacity(50, 10000)).resolves.toBeUndefined();
});
it("serializes writes and releases the lock after failure", async () => {
  await expect(
    exclusive("s", async () => {
      await expect(exclusive("s", async () => 1)).rejects.toBeInstanceOf(
        ConflictException,
      );
      throw new Error("interrupted");
    }),
  ).rejects.toThrow("interrupted");
  await expect(exclusive("s", async () => 2)).resolves.toBe(2);
});
it("requires an activated sender", () => {
  expect(() =>
    requireSender({
      allowEncryptedShare: true,
      allowShare: true,
      isActivated: false,
    }),
  ).toThrow(ForbiddenException);
});
it.each([
  [0, 1, 29],
  [0, 2, 28],
  [1, 1, 38],
  [0, 1, 40],
  [-1, 1, 38],
])("rejects malformed or oversized frames", (index, total, size) => {
  expect(() => frame(Buffer.alloc(size), index, total, 38)).toThrow(
    BadRequestException,
  );
});
