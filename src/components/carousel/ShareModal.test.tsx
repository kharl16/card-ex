import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ShareModal from "./ShareModal";
import CarouselShareHeader from "./CarouselShareHeader";
import { sharePreparedImages, saveAndOpenMessenger, prepareImageForShare, canShareFiles } from "@/lib/share";
vi.mock("@/lib/share", () => ({
  canShareFiles: vi.fn(() => true),
  prepareImageForShare: vi.fn(),
  sharePreparedImages: vi.fn(),
  saveAndOpenMessenger: vi.fn(),
  downloadSingleImage: vi.fn(),
  downloadAllAsZip: vi.fn(),
}));
vi.mock("./ImageSelectionDialog", () => ({ default: ({ open, mode, onConfirm }: { open: boolean; mode: string; onConfirm: (urls: string[]) => void }) => open && mode === "share" ? <button onClick={() => onConfirm(["https://media.example/selected-b.jpg"])}>Confirm selected photo</button> : null }));
const urls = ["https://media.example/selected-a.jpg", "https://media.example/selected-b.jpg"];
const files = urls.map((url) => new File([url], url.split("/").pop() || "photo.jpg", { type: "image/jpeg" }));
beforeEach(() => {
  vi.mocked(canShareFiles).mockReturnValue(true);
  vi.mocked(prepareImageForShare).mockImplementation(async (url) => files[urls.indexOf(url)] || null);
  vi.mocked(sharePreparedImages).mockResolvedValue({ ok: true });
  vi.mocked(saveAndOpenMessenger).mockResolvedValue({ ok: true });
});
afterEach(() => { vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe("selected-photo fallback", () => {
  it("opens ShareModal directly with only the selected photo instead of launching the system menu", async () => {
    render(<CarouselShareHeader carouselKind="products" imageUrls={urls} shareUrl="https://tagex.app/c/owner" cardSlug="owner" />);
    fireEvent.click(screen.getByRole("button", { name: "Share images" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm selected photo" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Share to Other Apps" })).toBeEnabled());
    expect(sharePreparedImages).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Share to Other Apps" }));
    await waitFor(() => expect(sharePreparedImages).toHaveBeenCalledWith([files[1]]));
  });
  it("saves the selected photo(s) and opens Messenger in one tap", async () => {
    const onOpenChange = vi.fn();
    render(<ShareModal open onOpenChange={onOpenChange} imageUrls={urls} publicCardUrl="https://tagex.app/c/owner" title="Caption" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Share to Other Apps" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Save & Open Messenger" }));
    await waitFor(() => expect(saveAndOpenMessenger).toHaveBeenCalledWith(urls, files));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it("sends every selected file from the Share to Other Apps tap and closes only after success", async () => {
    const onOpenChange = vi.fn();
    render(<ShareModal open onOpenChange={onOpenChange} imageUrls={urls} publicCardUrl="https://tagex.app/c/owner" title="Caption" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Share to Other Apps" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Share to Other Apps" }));
    await waitFor(() => expect(sharePreparedImages).toHaveBeenCalledWith(files));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it("downloads selected photos without copying links when file sharing is unsupported", async () => {
    vi.mocked(canShareFiles).mockReturnValue(false);
    const writeText = vi.fn();
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { downloadAllAsZip } = await import("@/lib/share");
    vi.mocked(downloadAllAsZip).mockResolvedValue({ ok: true });
    render(<ShareModal open onOpenChange={vi.fn()} imageUrls={urls} publicCardUrl="https://tagex.app/c/owner" title="Caption" />);
    fireEvent.click(screen.getByRole("button", { name: "Download photos (ZIP)" }));
    await waitFor(() => expect(downloadAllAsZip).toHaveBeenCalledWith({ imageUrls: urls, carouselKind: "brochure" }));
    expect(writeText).not.toHaveBeenCalled();
    expect(sharePreparedImages).not.toHaveBeenCalled();
  });
});
