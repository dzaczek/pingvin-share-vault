// Format v1. One random AES key per share. File ordinal and chunk number
// form a unique 96-bit nonce. Retries reuse the already sealed bytes.
export async function newSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return {
    token,
    key: await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
      "encrypt",
    ]),
  };
}

export function readSecret(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("Missing key");
  const raw = Uint8Array.from(
    atob(token.replaceAll("-", "+").replaceAll("_", "/") + "="),
    (c) => c.charCodeAt(0),
  );
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
}

function params(
  iv: Uint8Array<ArrayBuffer>,
  share: string,
  file: string,
  index: number,
  last: boolean,
) {
  return {
    name: "AES-GCM",
    iv,
    additionalData: new TextEncoder().encode(
      JSON.stringify(["vault-v1", share, file, index, last]),
    ),
  };
}

export async function seal(
  key: CryptoKey,
  share: string,
  file: string,
  ordinal: number,
  index: number,
  last: boolean,
  clear: ArrayBuffer,
) {
  const iv = new Uint8Array(12);
  const view = new DataView(iv.buffer);
  view.setUint32(4, ordinal);
  view.setUint32(8, index);
  const cipher = await crypto.subtle.encrypt(
    params(iv, share, file, index, last),
    key,
    clear,
  );
  return new Blob([iv, cipher, clear], { type: "application/octet-stream" });
}

export async function receive(
  stream: ReadableStream<Uint8Array>,
  key: CryptoKey,
  share: string,
  file: string,
  size: number,
  write: (bytes: ArrayBuffer) => Promise<void>,
) {
  if (!Number.isSafeInteger(size) || size < 0) throw new Error("Invalid size");
  const reader = stream.getReader();
  let pending: Uint8Array = new Uint8Array();
  async function take(length: number) {
    const buffer = new Uint8Array(length);
    let pos = 0;
    while (pos < length) {
      if (!pending.length) {
        const result = await reader.read();
        if (result.done) throw new Error("Truncated transfer");
        pending = result.value;
      }
      const n = Math.min(length - pos, pending.length);
      buffer.set(pending.subarray(0, n), pos);
      pending = pending.subarray(n);
      pos += n;
    }
    return buffer;
  }
  try {
    let index = 0,
      remaining = size;
    do {
      const header = await take(48);
      const length = new DataView(header.buffer).getUint32(0);
      if (length > 4 * 1024 * 1024 || length > remaining || (!length && size))
        throw new Error("Invalid frame");
      remaining -= length;
      const clear = await crypto.subtle.decrypt(
        params(header.slice(36), share, file, index++, remaining === 0),
        key,
        await take(length + 16),
      );
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", clear));
      if (hash.some((b, i) => b !== header[i + 4]))
        throw new Error("Scan copy mismatch");
      await write(clear);
    } while (remaining);
    if (pending.length || !(await reader.read()).done)
      throw new Error("Extra frames");
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
