import { probe, trusted, WindowScore } from "./tricorder";

describe("Tricorder", () => {
  it.each(["/.env", "/.git/config", "/./.../..//", "/api/%2E%2E/config"])(
    "recognizes %s",
    (path) => {
      expect(probe(path, "/api/legacy/test")).toBe("probe");
    },
  );
  it.each([
    "/share/abcd",
    "/api/files/abc/.env",
    "/favicon.ico",
    "/share/a?name=/.env",
    "/api/legacy/other",
  ])("ignores normal paths and query strings %s", (path) => {
    expect(probe(path, "/api/legacy/test")).toBeUndefined();
  });
  it("only matches this installation's link", () => {
    expect(probe("/api/legacy/test", "/api/legacy/test")).toBe("holodeck");
  });
  it("counts unique identities in a sliding minute", () => {
    const w = new WindowScore();
    expect(
      ["a", "a", "b", "c", "d", "e"].map((id, i) => w.add("odo", id, i, 5)),
    ).toEqual([5, 10, 15, 40, 40, 100]);
    expect(w.add("odo", "f", 60005, 5)).toBe(5);
  });
  it("counts distinct missing paths only", () => {
    const w = new WindowScore();
    for (let i = 0; i < 20; i++)
      expect(w.add("missing", "/same", i, 5)).toBe(0);
    for (let i = 0; i < 8; i++) w.add("missing", "/" + i, i + 21, 5);
    expect(w.add("missing", "/last", 31, 5)).toBe(30);
    expect(w.add("cms", "", 32, 5)).toBe(80);
  });
  it("checks IPv4 and IPv6 and rejects invalid networks", () => {
    const t = trusted("192.0.2.0/24, 2001:db8::/32");
    expect(t.check("192.0.2.47", "ipv4")).toBe(true);
    expect(t.check("192.0.3.47", "ipv4")).toBe(false);
    expect(t.check("2001:db8::1", "ipv6")).toBe(true);
    expect(() => trusted("127.0.0.1/99")).toThrow();
  });
});
