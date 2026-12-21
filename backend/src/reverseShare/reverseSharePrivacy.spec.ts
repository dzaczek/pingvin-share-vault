import { ReverseShareDTO } from "./dto/reverseShare.dto";
import { ReverseShareTokenWithShares } from "./dto/reverseShareTokenWithShares";
it("exposes the upload mode publicly but reserves notes for the owner", () => {
  const share = {
    token: "sample",
    description: "private note",
    easyUpload: true,
  };
  const visible = new ReverseShareDTO().from(share);
  expect(visible.easyUpload).toBe(true);
  expect(visible).not.toHaveProperty("description");
  expect(
    new ReverseShareTokenWithShares().fromList([share])[0].description,
  ).toBe(share.description);
});
