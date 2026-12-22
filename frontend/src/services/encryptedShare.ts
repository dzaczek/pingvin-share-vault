import { AxiosError } from "axios";
import { getNormalizedFileName } from "../utils/file.util";
import { newSecret, readSecret, receive, seal } from "../utils/encryptedShare";
import {
  isRetryableUploadError,
  CHUNK_RETRY_DELAY_MS,
  MAX_CHUNK_UPLOAD_RETRIES,
  withUploadInactivityTimeout,
} from "../utils/upload.util";
import api from "./api.service";
import shareService from "./share.service";
import type { FileUpload } from "../types/File.type";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The upload arrived, but the scan did not end in a clean verdict.
export class ScanError extends Error {
  constructor(readonly infected: boolean) {
    super("Scan not confirmed");
  }
}

export async function sendEncrypted(
  share: string,
  files: FileUpload[],
  limit: number,
  progress: (ordinal: number, percent: number) => void,
  scanning: () => void,
) {
  const { key, token } = await newSecret();
  const capacity = Math.min(4 * 1024 * 1024, Math.floor((limit - 28) / 2));
  if (!Number.isSafeInteger(capacity) || capacity < 1)
    throw new Error("Invalid chunk size");
  for (const [ordinal, file] of files.entries()) {
    const id = crypto.randomUUID();
    const totalChunks = Math.max(1, Math.ceil(file.size / capacity));
    if (totalChunks > 0xffffffff) throw new Error("Too many chunks");
    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const blob = file.slice(
        chunkIndex * capacity,
        (chunkIndex + 1) * capacity,
      );
      const body = await seal(
        key,
        share,
        id,
        ordinal,
        chunkIndex,
        chunkIndex === totalChunks - 1,
        await blob.arrayBuffer(),
      );
      for (let retry = 0; ; retry++) {
        try {
          await withUploadInactivityTimeout((signal, onUploadProgress) =>
            api.post("shares/" + share + "/files", body, {
              headers: { "Content-Type": "application/octet-stream" },
              signal,
              onUploadProgress,
              params: {
                id,
                name: getNormalizedFileName(file),
                chunkIndex,
                totalChunks,
                encrypted: "v1",
              },
            }),
          );
          break;
        } catch (error) {
          if (
            error instanceof AxiosError &&
            error.response?.data?.error === "unexpected_chunk_index" &&
            error.response.data.expectedChunkIndex === chunkIndex + 1
          )
            break;
          if (
            retry >= MAX_CHUNK_UPLOAD_RETRIES ||
            !isRetryableUploadError(error)
          )
            throw error;
          await wait(CHUNK_RETRY_DELAY_MS);
        }
      }
      progress(ordinal, Math.min(99, (100 * (chunkIndex + 1)) / totalChunks));
    }
  }
  scanning();
  await shareService.completeShare(share);
  let errors = 0;
  for (;;) {
    try {
      const { data } = await api.get("shares/" + share + "/encrypted-status", {
        timeout: 15000,
      });
      if (data.status === "CLEAN") return token;
      if (data.status !== "PENDING")
        throw new ScanError(data.status === "INFECTED");
      errors = 0;
    } catch (error) {
      if (!isRetryableUploadError(error) || ++errors > MAX_CHUNK_UPLOAD_RETRIES)
        throw error;
    }
    await wait(2000);
  }
}

export interface SealedFile {
  id: string;
  name: string;
  plainSize: string;
}
type Picker = (options: {
  suggestedName: string;
}) => Promise<FileSystemFileHandle>;
export const picker = () =>
  (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker;
export const memoryLimit = 128 * 1024 * 1024;
export async function saveEncrypted(
  share: string,
  file: SealedFile,
  token: string,
  progress: (n: number) => void,
) {
  const size = Number(file.plainSize);
  const choose = picker();
  if (!choose && size > memoryLimit)
    throw new Error("Streaming save unavailable");
  const name = file.name.split(/[\\/]/).pop() || "download";
  const handle = await choose?.call(window, { suggestedName: name });
  const key = await readSecret(token);
  const writer = await handle?.createWritable();
  const buffers: ArrayBuffer[] = [];
  try {
    const response = await fetch(
      "/api/shares/" +
        encodeURIComponent(share) +
        "/files/" +
        encodeURIComponent(file.id),
      { cache: "no-store" },
    );
    if (response.status !== 200 || !response.body)
      throw new Error("Download failed");
    let written = 0;
    await receive(response.body, key, share, file.id, size, async (bytes) => {
      if (writer) await writer.write(bytes);
      else buffers.push(bytes);
      written += bytes.byteLength;
      progress(Math.round((100 * written) / Math.max(size, 1)));
    });
    if (writer) await writer.close();
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(buffers, { type: "application/octet-stream" }),
      );
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }
  } catch (e) {
    await writer?.abort().catch(() => undefined);
    throw e;
  }
}
