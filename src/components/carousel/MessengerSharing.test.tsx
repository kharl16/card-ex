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
  it("sends only the selected photos as file attachments, without a caption or card link", async () => {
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

    const messengerButton = screen.getByRole("button", { name: "Messenger" });
    await waitFor(() => expect(messengerButton).toBeEnabled());
    fireEvent.click(messengerButton);

    await waitFor(() => expect(nativeShare).toHaveBeenCalledTimes(1));
    const payload = nativeShare.mock.calls[0][0] as ShareData;
    expect(Object.keys(payload)).toEqual(["files"]);
    expect(payload.files).toHaveLength(2);
    expect(payload.files?.map((file) => file.name)).toEqual([
      "selected-a.jpg",
      "selected-b.jpg",
    ]);
    expect(canShare).toHaveBeenCalledWith(payload);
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
