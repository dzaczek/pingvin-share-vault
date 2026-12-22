import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { SHARE_DIRECTORY } from "../constants";
import { PrismaService } from "../prisma/prisma.service";

// A single local writer serves the volume. Queue only writes by the same
// owner so that two shares cannot spend the same remaining quota.
const writers = new Map<string, Promise<void>>();
export async function withOwnerQuota<T>(
  owner: string,
  write: () => Promise<T>,
) {
  const prior = writers.get(owner);
  let release: () => void;
  const done = new Promise<void>((resolve) => {
    release = resolve;
  });
  writers.set(owner, done);
  try {
    await prior;
    return await write();
  } finally {
    release!();
    if (writers.get(owner) === done) writers.delete(owner);
  }
}

function missing<T>(error: NodeJS.ErrnoException, fallback: T) {
  if (error.code !== "ENOENT") throw error;
  return fallback;
}

// Use stored bytes as the budget for both copies. Completed files already
// appear in active storage usage, while partial files only exist on disk.
export async function pendingEncryptedUsage(
  prisma: PrismaService,
  owner: string,
  except?: string,
) {
  const shares = await prisma.share.findMany({
    where: {
      creatorId: owner,
      encrypted: true,
      scanStatus: { not: "CLEAN" },
      ...(except ? { id: { not: except } } : {}),
    },
    select: { id: true, files: { select: { size: true } } },
  });
  let partial = 0,
    completed = 0;
  for (const share of shares) {
    for (const file of share.files) completed += Number(file.size);
    const dir = join(SHARE_DIRECTORY, share.id);
    const names = await readdir(dir).catch((e) => missing(e, [] as string[]));
    for (const name of names) {
      if (!name.endsWith(".tmp-chunk")) continue;
      const info = await stat(join(dir, name)).catch((e) => missing(e, null));
      partial += info?.size ?? 0;
    }
  }
  return { partial, total: partial + completed };
}
