import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ShareModal from "./ShareModal";
import { shareSelectedVideo } from "@/lib/share";

const nativeShare = vi.fn();
const canShare = vi.fn();

beforeEach(() => {
  nativeShare.mockReset().mockResolvedValue(undefined);
  canShare.mockReset().mockReturnValue(true);
  vi.stubGlobal("navigator", {
    userAgent: "Mobile Messenger test",
    share: nativeShare,
    canShare,
  });
  vi.stubGlobal("fetch", vi.fn().mockImplementation(async (url) => ({
    ok: true,
    blob: async () => new Blob([`bytes for ${String(url)}`], { type: "image/jpeg" }),
  })));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Messenger sharing", () => {
  it("still sends file attachments through the Share to Other Apps button", async () => {
    const selectedPhotos = [
      "https://media.example/selected-a.jpg",
      "https://media.example/selected-b.jpg",
    ];

    render(
      <ShareModal
        open
        onOpenChange={vi.fn()}
        imageUrls={selectedPhotos}
        publicCardUrl="https://tagex.app/c/owner"
        title="Caption that must not replace the attachments"
      />,
    );

    const sharePhotosButton = screen.getByRole("button", { name: "Share to Other Apps" });
    await waitFor(() => expect(sharePhotosButton).toBeEnabled());
    fireEvent.click(sharePhotosButton);

    await waitFor(() => expect(nativeShare).toHaveBeenCalledTimes(1));
    const payload = nativeShare.mock.calls[0][0] as ShareData;
    expect(Object.keys(payload)).toEqual(["files"]);
    expect(payload).not.toHaveProperty("url");
    expect(payload).not.toHaveProperty("text");
    expect(payload.files).toHaveLength(2);
    expect(payload.files?.map((file) => file.name)).toEqual([
      "selected-a.jpg",
      "selected-b.jpg",
    ]);
    expect(canShare).toHaveBeenCalledWith(payload);
  });

  it("downloads the photo and opens Messenger when tapping Save & Open Messenger", async () => {
    const createObjectURL = vi.fn(() => "blob:selected-a");
    const revokeObjectURL = vi.fn();
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));

    render(
      <ShareModal
        open
        onOpenChange={vi.fn()}
        imageUrls={["https://media.example/selected-a.jpg"]}
        publicCardUrl="https://tagex.app/c/owner"
        title="Selected photo"
      />,
    );

    const shareOtherButton = screen.getByRole("button", { name: "Share to Other Apps" });
    await waitFor(() => expect(shareOtherButton).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Save & Open Messenger" }));

    await waitFor(() => expect(openSpy).toHaveBeenCalledWith("https://m.me/", "_blank", "noopener,noreferrer"));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(nativeShare).not.toHaveBeenCalled();
    openSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("shares a hosted video's own provider link, without the caption or card link", async () => {
    await shareSelectedVideo({
      source: "youtube",
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      title: "Caption that must not replace the video link",
    });

    expect(nativeShare).toHaveBeenCalledTimes(1);
    const payload = nativeShare.mock.calls[0][0] as ShareData;
    expect(payload).toEqual({ url: "https://youtu.be/dQw4w9WgXcQ" });
    expect(payload).not.toHaveProperty("files");
    expect(payload).not.toHaveProperty("text");
  });
});
