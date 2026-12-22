import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { S3FileService } from "./s3.service";

function build() {
  const send = jest.fn();
  const files = jest.fn().mockResolvedValue([{ name: "a" }]);
  const service = new S3FileService(
    { file: { findMany: files } } as never,
    {
      get: (key: string) => (key === "s3.bucketPath" ? "/root/" : "bucket"),
    } as never,
    {} as never,
  );
  jest
    .spyOn(service, "getS3Instance")
    .mockReturnValue({ send } as unknown as S3Client);
  return { send, files, service };
}

const first = { Contents: [{ Key: "root/s/a" }, { Key: "root/s/b" }] };

it("follows continuation tokens and retries only the failed keys", async () => {
  const { send, service } = build();
  send
    .mockResolvedValueOnce({
      ...first,
      IsTruncated: true,
      NextContinuationToken: "next",
    })
    .mockResolvedValueOnce({ Errors: [{ Key: "root/s/b" }] })
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ Contents: [{ Key: "root/s/c" }] })
    .mockResolvedValueOnce({});
  await service.deleteAllFiles("s");
  const calls = send.mock.calls.map(([cmd]) => cmd);
  expect(calls.map((c) => c.constructor)).toEqual([
    ListObjectsV2Command,
    DeleteObjectsCommand,
    DeleteObjectCommand,
    ListObjectsV2Command,
    DeleteObjectsCommand,
  ]);
  expect(calls[2].input.Key).toBe("root/s/b");
  expect(calls[3].input.ContinuationToken).toBe("next");
  expect(calls[4].input.Delete.Objects).toEqual([{ Key: "root/s/c" }]);
});

it("propagates a failed retry so cleanup retains the database record", async () => {
  const { send, service } = build();
  send
    .mockResolvedValueOnce(first)
    .mockRejectedValueOnce(new Error("unsupported"))
    .mockRejectedValueOnce(new Error("denied"));
  await expect(service.deleteAllFiles("s")).rejects.toThrow("denied");
});

it("uses recorded filenames when listing is denied", async () => {
  const { send, service } = build();
  send
    .mockRejectedValueOnce(Object.assign(new Error(), { name: "AccessDenied" }))
    .mockResolvedValueOnce({});
  await service.deleteAllFiles("s");
  expect(send.mock.calls[1][0].input.Key).toBe("root/s/a");
});

it.each([
  { Contents: [{ Key: "root/other/a" }] },
  { ...first, IsTruncated: true },
])("rejects inconsistent listings", async (page) => {
  const { send, service } = build();
  send.mockResolvedValueOnce(page);
  await expect(service.deleteAllFiles("s")).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(1);
});

it("never falls back to recorded names after an incomplete page traversal", async () => {
  const { service, files, send } = build();
  send
    .mockResolvedValueOnce({
      ...first,
      IsTruncated: true,
      NextContinuationToken: "page2",
    })
    .mockResolvedValueOnce({})
    .mockRejectedValueOnce(
      Object.assign(new Error("listing interrupted"), { name: "AccessDenied" }),
    );
  await expect(service.deleteAllFiles("s")).rejects.toThrow(
    "listing interrupted",
  );
  expect(files).not.toHaveBeenCalled();
  expect(send).toHaveBeenCalledTimes(3);
});

it("reports a failed individual delete when listing is unavailable", async () => {
  const { service, send } = build();
  send
    .mockRejectedValueOnce(Object.assign(new Error(), { name: "AccessDenied" }))
    .mockRejectedValueOnce(new Error("delete failed"));
  await expect(service.deleteAllFiles("s")).rejects.toThrow("delete failed");
  expect(send.mock.calls[1][0].input).toMatchObject({
    Bucket: "bucket",
    Key: "root/s/a",
  });
});
