import { downloadUrl, filePath, previewUrl } from "./fileUrl.util";

describe("file URLs", () => {
  it("keeps previews on the same origin and supports padded legacy IDs", () => {
    expect(previewUrl("album_A-2", "id==")).toBe(
      "/api/shares/album_A-2/files/id%3D%3D?download=false",
    );
    expect(filePath("share", "file")).toBe("/shares/share/files/file");
  });

  it("keeps ZIP downloads and recipient tracking separate", () => {
    expect(downloadUrl("share", "zip")).toBe("/api/shares/share/files/zip");
    expect(downloadUrl("share", "file", "a & b", true)).toBe(
      "/api/shares/share/files/file?download=true&recipient=a%20%26%20b",
    );
  });

  it.each(["", ".", "..", "a/b", "a?b", "a#b", "a b", "a=b", "==="])(
    "rejects an invalid path segment %j",
    (id) => {
      expect(() => previewUrl(id, "file")).toThrow();
      expect(() => downloadUrl("share", id)).toThrow();
    },
  );
});
