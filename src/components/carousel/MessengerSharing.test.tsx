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
  it("copies and shares the selected photo using the verified tagex.app proxy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share: nativeShare, canShare, clipboard: { writeText } });
    vi.mocked(fetch).mockResolvedValue({ ok: true, redirected: false, headers: new Headers({ "content-type": "image/jpeg" }), blob: async () => new Blob(["photo"], { type: "image/jpeg" }) } as Response);
    render(<ShareModal open onOpenChange={vi.fn()} imageUrls={["https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/object/public/carousel-photos/selected.jpg"]} publicCardUrl="https://tagex.app/c/owner" title="Selected photo" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Copy photo link" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Copy photo link" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://tagex.app/storage/carousel-photos/selected.jpg"));
    fireEvent.click(screen.getByRole("button", { name: "Messenger" }));
    await waitFor(() => expect(nativeShare).toHaveBeenCalledWith({ url: "https://tagex.app/storage/carousel-photos/selected.jpg" }));
    expect(JSON.stringify(nativeShare.mock.calls)).not.toContain("supabase.co");
  });

  it("blocks unready branded photo links without blocking working file attachments", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, redirected: false, headers: new Headers({ "content-type": "text/html" }), blob: async () => new Blob(["photo"], { type: "image/jpeg" }) } as Response);
    render(<ShareModal open onOpenChange={vi.fn()} imageUrls={["https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/object/public/carousel-photos/not-ready.jpg"]} publicCardUrl="https://tagex.app/c/owner" title="Selected photo" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Retry photo links" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Copy photo link" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Messenger" })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("button", { name: "Share to Other Apps" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Share to Other Apps" }));
    await waitFor(() => expect(nativeShare).toHaveBeenCalledTimes(1));
    expect(Object.keys(nativeShare.mock.calls[0][0])).toEqual(["files"]);
  });

  it("sends the selected photo's own link so Messenger shows the picture", async () => {
    render(
      <ShareModal
        open
        onOpenChange={vi.fn()}
        imageUrls={["https://media.example/selected-a.jpg"]}
        publicCardUrl="https://tagex.app/c/owner"
        title="Caption that must not replace the photo"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Messenger" }));

    await waitFor(() => expect(nativeShare).toHaveBeenCalledTimes(1));
    expect(nativeShare.mock.calls[0][0]).toEqual({ url: "https://media.example/selected-a.jpg" });
  });

  it("sends every selected photo's link, never the card link", async () => {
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
        title="Caption that must not replace the photos"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Messenger" }));

    await waitFor(() => expect(nativeShare).toHaveBeenCalledTimes(1));
    const payload = nativeShare.mock.calls[0][0] as ShareData;
    expect(payload.url).toBe("https://media.example/selected-a.jpg");
    expect(payload.text).toBe(selectedPhotos.join("\n"));
    expect(JSON.stringify(payload)).not.toContain("tagex.app");
    expect(payload).not.toHaveProperty("files");
  });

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
