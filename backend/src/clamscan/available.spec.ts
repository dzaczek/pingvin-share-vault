import { createServer, Server } from "node:net";

const port = 39310;
jest.mock("../constants", () => ({
  ...jest.requireActual("../constants"),
  CLAMAV_HOST: "127.0.0.1",
  CLAMAV_PORT: 39310,
}));
import { ClamScanService } from "./clamscan.service";

const service = () => new ClamScanService({} as any, {} as any);
let server: Server;
const clamd = (answer: string) =>
  new Promise<void>((resolve) => {
    server = createServer((socket) => {
      socket.on("error", () => undefined);
      socket.on("data", () => socket.end(answer));
    }).listen(port, "127.0.0.1", resolve);
  });
afterEach(() => new Promise((done) => (server ? server.close(done) : done(0))));

it("is false while nothing listens", async () => {
  expect(await service().available()).toBe(false);
});
it("is true once clamd answers", async () => {
  await clamd("PONG\0");
  expect(await service().available()).toBe(true);
});
it("is false for something that is not clamd", async () => {
  await clamd("HTTP/1.1 400 Bad Request");
  expect(await service().available()).toBe(false);
});
