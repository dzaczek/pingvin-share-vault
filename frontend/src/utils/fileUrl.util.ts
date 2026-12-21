// The API also accepts older IDs with trailing base64 padding.
function segment(id: string) {
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]+={0,2}$/.test(id)) {
    throw new Error("Invalid file or share ID");
  }
  return encodeURIComponent(id);
}

// Axios already supplies the /api prefix.
export function filePath(shareId: string, fileId: string) {
  return `/shares/${segment(shareId)}/files/${segment(fileId)}`;
}

export function previewUrl(shareId: string, fileId: string) {
  return `/api${filePath(shareId, fileId)}?download=false`;
}

export function downloadUrl(
  shareId: string,
  fileId: string,
  recipientId?: string,
  forceDownload = false,
) {
  const params = [];
  if (forceDownload) params.push("download=true");
  if (recipientId) params.push(`recipient=${encodeURIComponent(recipientId)}`);
  const query = params.length ? "?" + params.join("&") : "";
  return `/api${filePath(shareId, fileId)}${query}`;
}
