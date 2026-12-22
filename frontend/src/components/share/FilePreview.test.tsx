import { screen } from "@testing-library/react";
import api from "../../services/api.service";
import { renderWithProviders } from "../../test/renderWithProviders";
import FilePreview from "./FilePreview";

jest.mock("../../services/api.service", () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

// a shared file must not make the reader's browser request paths its author
// picked, that could get the reader banned or tell the author who reads it
it("shows the description of a markdown image instead of loading it", async () => {
  (api.get as jest.Mock).mockResolvedValue({
    data: "# Hello\n\n![logo](/api/.env)\n\n![][pixel]\n\n[pixel]: https://example.org/p.png",
  });
  const { container } = renderWithProviders(
    <FilePreview shareId="share" fileId="file" mimeType="text/plain" />,
  );

  expect(await screen.findByText("Hello")).toBeInTheDocument();
  expect(screen.getByText("logo")).toBeInTheDocument();
  expect(container.querySelector("img")).toBeNull();
});
