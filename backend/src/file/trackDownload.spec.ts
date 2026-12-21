import { EventEmitter } from "events";
import { Readable } from "stream";
import { trackDownload } from "./file.controller";
it.each([
  [3, 1],
  [4, 0],
])("checks the expected %i bytes before notifying", async (expected, calls) => {
  const res = Object.assign(new EventEmitter(), {
    req: { method: "GET" },
    statusCode: 200,
  });
  const notify = jest.fn();
  const stream = trackDownload(
    res as any,
    Readable.from([Buffer.from("abc")]),
    expected,
    notify,
  );
  for await (const chunk of stream) expect(chunk.length).toBe(3);
  expect(notify).not.toHaveBeenCalled();
  res.emit("finish");
  expect(notify).toHaveBeenCalledTimes(calls);
});
