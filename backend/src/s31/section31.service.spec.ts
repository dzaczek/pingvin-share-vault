import { Section31Service } from "./section31.service";
import { Policy } from "./tricorder";
import { EventEmitter } from "node:events";

const client = "192.0.2.1";
async function fixture(options: Partial<Policy> = {}) {
  const create = jest.fn();
  const db = {
    s31Event: { create, findMany: async () => [] },
    s31Policy: {
      upsert: async () => ({
        marker: "fixture",
        settings: JSON.stringify({
          ...new Policy(),
          mode: "protect",
          ...options,
        }),
      }),
    },
  };
  const service = new Section31Service(db as any);
  await service.onModuleInit();
  function visit(path: string, headers = {}) {
    const res = Object.assign(new EventEmitter(), {
      statusCode: 200,
      status: jest.fn().mockReturnThis(),
      end: jest.fn(),
      setHeader: jest.fn(),
      locals: {},
    });
    const next = jest.fn();
    service.middleware(
      {
        method: "GET",
        path,
        originalUrl: path,
        headers,
        ip: "::ffff:" + client,
      } as any,
      res as any,
      next,
    );
    return { res, next };
  }
  return { service, create, visit };
}
it("returns a plain 404 on the installation decoy and leaves active sessions alone", async () => {
  const { visit, service, create } = await fixture();
  const link = visit("/api/configs").res.setHeader.mock.calls[0][1];
  expect(link).toMatch(/^\/api\/legacy\/[a-f0-9]{24}$/);
  const { res, next } = visit(link);
  expect(res.status).toHaveBeenCalledWith(404);
  expect(next).not.toHaveBeenCalled();
  expect(service.denied(client)).toBe(true);
  expect(visit("/api/users/me").next).toHaveBeenCalled();
  expect(create).toHaveBeenCalledTimes(1);
});
it("does not score cross-site embedded resources or trusted networks", async () => {
  const { visit, service } = await fixture();
  visit("/.env", { "sec-fetch-site": "cross-site" });
  expect(service.denied(client)).toBe(false);
  const trusted = await fixture({ starfleet: "192.0.2.0/24" });
  trusted.visit("/.env");
  expect(trusted.service.denied(client)).toBe(false);
});
it("disables signals independently", async () => {
  const { visit, service, create } = await fixture({
    holodeck: false,
    odo: false,
    tricorder: false,
  });
  expect(visit("/api/configs").res.setHeader).not.toHaveBeenCalled();
  visit("/.env");
  await service.failed(client, "user");
  expect(create).not.toHaveBeenCalled();
});
it("applies a temporary limit after ten different API misses", async () => {
  const { visit, service } = await fixture();
  for (let n = 0; n < 10; n++) {
    const { res } = visit("/api/missing-" + n);
    res.statusCode = 404;
    res.emit("finish");
  }
  expect([1, 2, 3, 4].map(() => service.denied(client))).toEqual([
    false,
    false,
    false,
    true,
  ]);
});

// an image in a shared file, or a gallery whose share is gone, makes the
// browser of an innocent visitor ask for these paths
it.each(["same-origin", "same-site"])(
  "does not score requests a page of this instance sent (%s)",
  async (site) => {
    const { visit, service, create } = await fixture();
    const headers = { "sec-fetch-site": site };
    expect(visit("/api/.env", headers).next).toHaveBeenCalled();
    for (let n = 0; n < 40; n++) {
      const { res } = visit("/api/shares/gone/files/" + n, headers);
      res.statusCode = 404;
      res.emit("finish");
    }
    expect(create).not.toHaveBeenCalled();
    expect(service.denied(client)).toBe(false);
  },
);
it.each([{}, { "sec-fetch-site": "none" }])(
  "still scores a probe that no page sent (%j)",
  async (headers) => {
    const { visit, service } = await fixture();
    visit("/api/.env", headers);
    expect(service.denied(client)).toBe(true);
  },
);

it("counts the files of one missing share once", async () => {
  const { visit, service, create } = await fixture();
  for (let n = 0; n < 45; n++) {
    const { res } = visit("/api/shares/gone/files/" + n);
    res.statusCode = 404;
    res.emit("finish");
  }
  expect(create).not.toHaveBeenCalled();
  expect(service.denied(client)).toBe(false);
});
