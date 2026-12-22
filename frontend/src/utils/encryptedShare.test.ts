/** @jest-environment node */
import { createHash } from "node:crypto";
import { newSecret, readSecret, receive, seal } from "./encryptedShare";

async function sample(files = ["first", "second"]) {
  const { key, token } = await newSecret();
  const frames = await Promise.all(
    files.map(async (part, index) => {
      const bytes = new TextEncoder().encode(part);
      const wire = await seal(
        key,
        "share",
        "file",
        0,
        index,
        index === files.length - 1,
        bytes.buffer,
      );
      const data = Buffer.from(await wire.arrayBuffer());
      expect(data.subarray(28 + bytes.length).toString()).toBe(part);
      const size = Buffer.alloc(4);
      size.writeUInt32BE(bytes.length);
      return Buffer.concat([
        size,
        createHash("sha256").update(bytes).digest(),
        data.subarray(0, bytes.length + 28),
      ]);
    }),
  );
  return { frames, token };
}
async function download(frames: Buffer[], token: string, size = 11) {
  const result: Buffer[] = [];
  const data = Buffer.concat(frames);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let pos = 0; pos < data.length; pos += 7)
        controller.enqueue(data.subarray(pos, pos + 7));
      controller.close();
    },
  });
  await receive(
    stream,
    await readSecret(token),
    "share",
    "file",
    size,
    async (part) => {
      result.push(Buffer.from(part));
    },
  );
  return Buffer.concat(result).toString();
}
it("reassembles authenticated frames across arbitrary network boundaries", async () => {
  const { frames, token } = await sample();
  expect(await download(frames, token)).toBe("firstsecond");
});
it("handles an empty file", async () => {
  const { frames, token } = await sample([""]);
  expect(await download(frames, token, 0)).toBe("");
});
it("rejects a missing or incorrect key", async () => {
  const { frames } = await sample();
  await expect(download(frames, "")).rejects.toThrow();
  await expect(download(frames, (await newSecret()).token)).rejects.toThrow();
});
it.each([4, 36, 48])(
  "rejects changes to the scan digest, IV or ciphertext at offset %i",
  async (offset) => {
    const { frames, token } = await sample();
    frames[0][offset] ^= 1;
    await expect(download(frames, token)).rejects.toThrow();
  },
);
it("rejects reordered, truncated and extended streams", async () => {
  const { frames, token } = await sample();
  for (const parts of [
    [frames[1], frames[0]],
    [frames[0]],
    [...frames, frames[0]],
  ])
    await expect(download(parts, token)).rejects.toThrow();
});
