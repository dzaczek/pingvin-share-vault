import { ClamScanService } from "./clamscan.service";

function build() {
  const identity = { id: "share", createdAt: new Date() };
  const updateMany = jest.fn().mockResolvedValue({ count: 1 });
  const deleteMany = jest.fn();
  const deleteAllFiles = jest.fn();
  const service = new ClamScanService(
    { deleteAllFiles } as never,
    {
      share: { findUnique: async () => identity, updateMany },
      file: { deleteMany },
    } as never,
  );
  const check = jest.spyOn(service, "check").mockResolvedValue({
    infectedFiles: [{ id: "file", name: "private.txt" }],
    scanFailed: false,
  });
  return { service, identity, check, updateMany, deleteMany, deleteAllFiles };
}

it("records infection before cleanup and retains metadata on storage failure", async () => {
  const { service, identity, updateMany, deleteMany, deleteAllFiles } = build();
  deleteAllFiles.mockRejectedValue(new Error("storage offline"));
  await service.checkAndRemove(identity.id);
  expect(updateMany).toHaveBeenCalledWith({
    where: identity,
    data: {
      scanStatus: "INFECTED",
      removedReason: expect.stringContaining("malware"),
    },
  });
  expect(updateMany.mock.invocationCallOrder[0]).toBeLessThan(
    deleteAllFiles.mock.invocationCallOrder[0],
  );
  expect(deleteMany).not.toHaveBeenCalled();
});

it("does not delete a replacement share when the original disappeared during scanning", async () => {
  const { service, identity, updateMany, deleteAllFiles } = build();
  updateMany.mockResolvedValue({ count: 0 });
  await service.checkAndRemove(identity.id);
  expect(deleteAllFiles).not.toHaveBeenCalled();
});

it("records scan exceptions without overwriting an infection", async () => {
  const { service, identity, check, updateMany, deleteAllFiles } = build();
  check.mockRejectedValue(new Error("unavailable"));
  await service.checkAndRemove(identity.id);
  expect(updateMany).toHaveBeenCalledWith({
    where: { ...identity, removedReason: null },
    data: { scanStatus: "FAILED" },
  });
  expect(deleteAllFiles).not.toHaveBeenCalled();
});

it("deletes only the scanned generation of the share", async () => {
  const { service, identity, deleteAllFiles, deleteMany } = build();
  await service.checkAndRemove(identity.id);
  expect(deleteAllFiles).toHaveBeenCalledWith(identity.id, identity.createdAt);
  expect(deleteMany).toHaveBeenCalledWith({
    where: { shareId: identity.id, share: { createdAt: identity.createdAt } },
  });
});

it.each([
  { scanFailed: true, status: "FAILED" },
  { scanFailed: false, status: "CLEAN" },
])(
  "records $status without deleting any files",
  async ({ scanFailed, status }) => {
    const { service, identity, check, updateMany, deleteMany, deleteAllFiles } =
      build();
    check.mockResolvedValue({ infectedFiles: [], scanFailed });
    await service.checkAndRemove(identity.id);
    expect(updateMany).toHaveBeenCalledWith({
      where: { ...identity, removedReason: null },
      data: { scanStatus: status },
    });
    expect(deleteAllFiles).not.toHaveBeenCalled();
    expect(deleteMany).not.toHaveBeenCalled();
  },
);

it("retains an infection verdict when another file could not be scanned", async () => {
  const { service, identity, check, updateMany } = build();
  check.mockResolvedValue({
    infectedFiles: [{ id: "f1", name: "fixture" }],
    scanFailed: true,
  });
  await service.checkAndRemove(identity.id);
  expect(updateMany).toHaveBeenCalledTimes(1);
  expect(updateMany).toHaveBeenCalledWith({
    where: identity,
    data: expect.objectContaining({ scanStatus: "INFECTED" }),
  });
});
