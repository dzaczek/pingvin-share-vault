import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import { mkdir, open, rm, stat, statfs } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { SHARE_DIRECTORY } from "../constants";

type Identity = { id: string; createdAt: Date };
export const quarantineRoot =
  process.env.ENCRYPTED_QUARANTINE_DIR || join(tmpdir(), "pingvin-quarantine");
export async function checkCapacity(bytes: number, limit: number) {
  const capacity = Math.min(4 * 1024 * 1024, Math.floor((limit - 28) / 2));
  if (
    !Number.isSafeInteger(bytes) ||
    bytes < 0 ||
    !Number.isSafeInteger(capacity) ||
    capacity < 1
  )
    throw new BadRequestException("Invalid encrypted upload size");
  await mkdir(quarantineRoot, { recursive: true, mode: 0o700 });
  await mkdir(SHARE_DIRECTORY, { recursive: true });
  const [a, b, plain, disk] = await Promise.all([
    stat(quarantineRoot),
    stat(SHARE_DIRECTORY),
    statfs(quarantineRoot),
    statfs(SHARE_DIRECTORY),
  ]);
  const stored = bytes + Math.max(1, Math.ceil(bytes / capacity)) * overhead;
  if (
    plain.bavail * plain.bsize < bytes ||
    disk.bavail * disk.bsize < stored + (a.dev === b.dev ? bytes : 0)
  )
    throw new BadRequestException(
      "Insufficient space for encrypted upload and scan",
    );
  return stored;
}
export function quarantine(share: Identity) {
  return join(
    quarantineRoot,
    createHash("sha256")
      .update(JSON.stringify([SHARE_DIRECTORY, share.id, share.createdAt]))
      .digest("hex"),
  );
}
export function purge(share: Identity) {
  return rm(quarantine(share), { recursive: true, force: true });
}
export function requireSender(user?: {
  allowShare: boolean;
  allowEncryptedShare?: boolean;
  isActivated: boolean;
}) {
  if (!user?.allowShare || !user.allowEncryptedShare || !user.isActivated)
    throw new ForbiddenException("Encrypted uploads disabled");
}

// The local store has a single writer. Finish and paired writes must not overlap.
const busy = new Set<string>();
export async function exclusive<T>(id: string, action: () => Promise<T>) {
  if (busy.has(id)) throw new ConflictException("Upload in progress");
  busy.add(id);
  try {
    return await action();
  } finally {
    busy.delete(id);
  }
}

// Wire: nonce(12), GCM ciphertext with tag(16), then the equal-length clear copy.
// Stored frame: clear length (uint32 BE), server SHA-256, nonce, ciphertext and tag.
export const overhead = 64;
export function frame(
  data: Buffer,
  index: number,
  total: number,
  limit: number,
) {
  const capacity = Math.min(4 * 1024 * 1024, Math.floor((limit - 28) / 2));
  const size = (data.length - 28) / 2;
  if (
    !Buffer.isBuffer(data) ||
    !Number.isSafeInteger(index) ||
    !Number.isSafeInteger(total) ||
    index < 0 ||
    index >= total ||
    total > 0xffffffff ||
    !Number.isSafeInteger(capacity) ||
    capacity < 1 ||
    !Number.isInteger(size) ||
    size < 0 ||
    size > capacity ||
    (size === 0 && total !== 1) ||
    (index < total - 1 && size !== capacity)
  )
    throw new BadRequestException("Invalid encrypted frame");
  const clear = data.subarray(28 + size);
  const header = Buffer.alloc(36);
  header.writeUInt32BE(size);
  createHash("sha256").update(clear).digest().copy(header, 4);
  return {
    clear,
    stored: Buffer.concat([header, data.subarray(0, 28 + size)]),
    capacity,
  };
}

export async function appendPair(
  share: Identity,
  id: string,
  offset: number,
  clear: Buffer,
  stored: Buffer,
  target: string,
) {
  const dir = quarantine(share);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const plain = join(dir, id);
  const [a, b, space] = await Promise.all([
    stat(dir),
    stat(SHARE_DIRECTORY),
    statfs(dir),
  ]);
  if (
    space.bavail * space.bsize <
    clear.length + (a.dev === b.dev ? stored.length : 0)
  )
    throw new BadRequestException("Insufficient quarantine space");
  const file = await open(plain, offset === 0 ? "wx" : "r+", 0o600);
  try {
    if ((await file.stat()).size !== offset)
      throw new ConflictException("Incomplete clear copy");
    const cipher = await open(target, offset === 0 ? "wx" : "r+", 0o600);
    try {
      const previous = (await cipher.stat()).size;
      try {
        if (
          (await file.write(clear, 0, clear.length, offset)).bytesWritten !==
            clear.length ||
          (await cipher.write(stored, 0, stored.length, previous))
            .bytesWritten !== stored.length
        )
          throw new Error("Incomplete write");
      } catch (error) {
        await Promise.all([file.truncate(offset), cipher.truncate(previous)]);
        throw error;
      }
    } finally {
      await cipher.close();
    }
  } finally {
    await file.close();
  }
}
