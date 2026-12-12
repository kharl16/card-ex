import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prepareImageForShare, shareSingleImage, shareAllImages, sharePreparedImages, saveAndOpenMessenger, shareSelectedVideo } from "./share";
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));
const share = vi.fn();
const canShare = vi.fn();
let seq = 0;
const photo = () => `https://example.com/selected-${++seq}.jpg`;
beforeEach(() => {
  share.mockReset().mockResolvedValue(undefined);
  canShare.mockReset().mockReturnValue(true);
  vi.stubGlobal("navigator", { userAgent: "Desktop browser", share, canShare });
  vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => ({ ok: true, blob: async () => new Blob(["selected photo bytes"], { type: "image/jpeg" }) })));
});
afterEach(() => vi.unstubAllGlobals());

describe("selected-media sharing", () => {
  it("sends optimized JPEG bytes with a JPEG filename even when the selected photo URL ends in PNG", async () => {
    const imageUrl = `https://example.com/optimized-${++seq}.png`;
    await shareSingleImage({ imageUrl, url: "https://tagex.app/c/owner" });
    const payload = share.mock.calls[0][0] as ShareData;
    expect(Object.keys(payload)).toEqual(["files"]);
    expect(payload.files?.[0].name).toBe(`optimized-${seq}.jpg`);
    expect(payload.files?.[0].type).toBe("image/jpeg");
    expect(payload.files?.[0].size).toBe(new Blob(["selected photo bytes"]).size);
  });
  it("shares the selected photo file without caption or card URL, including on desktops", async () => {
    const imageUrl = photo();
    expect((await shareSingleImage({ imageUrl, text: "Caption", url: "https://tagex.app/c/owner" })).ok).toBe(true);
    const payload = share.mock.calls[0][0];
    expect(Object.keys(payload)).toEqual(["files"]);
    expect(payload.files[0]).toBeInstanceOf(File);
    expect(payload.files[0].name).toBe(new URL(imageUrl).pathname.slice(1));
    expect(payload.files[0].size).toBe(new Blob(["selected photo bytes"]).size);
    expect(canShare).toHaveBeenCalledWith(payload);
  });
  it("offers retry/download instead of silently sharing a card link when file sharing is unsupported", async () => {
    canShare.mockReturnValue(false);
    const imageUrl = photo();
    const result = await shareSingleImage({ imageUrl, url: "https://tagex.app/c/owner" });
    expect(result.showModal).toBe(true);
    expect(result.modalData?.imageUrls).toEqual([imageUrl]);
    expect(share).not.toHaveBeenCalled();
  });
  it("doesn't send a link or HTML attachment after a failed photo fetch", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, blob: async () => new Blob(["error page"], { type: "text/html" }) } as Response);
    expect((await shareSingleImage({ imageUrl: photo() })).showModal).toBe(true);
    expect(share).not.toHaveBeenCalled();
  });
  it("lets a fresh retry tap share the prepared file without another fetch", async () => {
    const imageUrl = photo();
    const file = await prepareImageForShare(imageUrl);
    share.mockRejectedValueOnce(new DOMException("Activation expired", "NotAllowedError"));
    expect((await shareSingleImage({ imageUrl })).showModal).toBe(true);
    if (!file) throw new Error("Photo was not prepared");
    expect((await sharePreparedImages([file])).ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[1][0]).toEqual({ files: [file] });
  });
  it("does not retry or substitute a link after the person cancels", async () => {
    share.mockRejectedValue(new DOMException("Cancelled", "AbortError"));
    expect(await shareSingleImage({ imageUrl: photo() })).toEqual({ ok: false, reason: "cancelled" });
    expect(share).toHaveBeenCalledTimes(1);
  });
  it("shares only selected photos in order even when downloads finish out of order", async () => {
    const urls = [photo(), photo()];
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (url === urls[0]) await new Promise((resolve) => setTimeout(resolve, 15));
      return { ok: true, blob: async () => new Blob([String(url)], { type: "image/jpeg" }) } as Response;
    });
    await shareAllImages({ imageUrls: urls, carouselKind: "products", url: "https://tagex.app/c/owner" });
    expect(Object.keys(share.mock.calls[0][0])).toEqual(["files"]);
    expect(share.mock.calls[0][0].files.map((file: File) => file.name)).toEqual(urls.map((url) => new URL(url).pathname.slice(1)));
  });
  it("never silently drops a selected photo if one download fails", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response);
    const urls = [photo(), photo()];
    const result = await shareAllImages({ imageUrls: urls, carouselKind: "products" });
    expect(result.modalData?.imageUrls).toEqual(urls);
    expect(share).not.toHaveBeenCalled();
  });
  it("downloads the prepared photo and opens Messenger in one tap", async () => {
    const imageUrl = photo();
    const file = new File(["photo bytes"], "selected-photo.jpg", { type: "image/jpeg" });
    const createObjectURL = vi.fn(() => "blob:selected-photo");
    const revokeObjectURL = vi.fn();
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));
    expect((await saveAndOpenMessenger([imageUrl], [file])).ok).toBe(true);
    expect(createObjectURL).toHaveBeenCalledWith(file);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(openSpy).toHaveBeenCalledWith("https://m.me/", "_blank", "noopener,noreferrer");
    openSpy.mockRestore();
    clickSpy.mockRestore();
  });
  it("saves several prepared photos individually and opens Messenger before the downloads", async () => {
    const urls = [photo(), photo(), photo()];
    const files = urls.map((url, index) => new File([`photo ${index}`], `selected-${index + 1}.jpg`, { type: "image/jpeg" }));
    const createObjectURL = vi.fn((_blob: Blob) => "blob:selected-photo");
    const revokeObjectURL = vi.fn();
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));

    expect((await saveAndOpenMessenger(urls, files)).ok).toBe(true);
    expect(openSpy).toHaveBeenCalledWith("https://m.me/", "_blank", "noopener,noreferrer");
    expect(clickSpy).toHaveBeenCalledTimes(3);
    expect(createObjectURL.mock.calls.map(([blob]) => blob)).toEqual(files);
    expect(openSpy.mock.invocationCallOrder[0]).toBeLessThan(clickSpy.mock.invocationCallOrder[0]);
    expect(fetch).not.toHaveBeenCalled();
    openSpy.mockRestore();
    clickSpy.mockRestore();
  });
  it("opens Messenger immediately even when several photos still need preparing", async () => {
    const urls = [photo(), photo()];
    const finishFetches: Array<(response: Response) => void> = [];
    vi.mocked(fetch).mockImplementation(() => new Promise<Response>((resolve) => { finishFetches.push(resolve); }));
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:selected-photo"), revokeObjectURL: vi.fn() }));

    const saving = saveAndOpenMessenger(urls);
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    finishFetches.forEach((finish) => finish({ ok: true, blob: async () => new Blob(["photo"], { type: "image/jpeg" }) } as Response));
    expect((await saving).ok).toBe(true);
    expect(clickSpy).toHaveBeenCalledTimes(2);
    openSpy.mockRestore();
    clickSpy.mockRestore();
  });
  it.each([
    ["youtube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ"],
    ["gdrive", "https://drive.google.com/file/d/selected123/preview", "https://drive.google.com/file/d/selected123/view"],
    ["facebook", "https://www.facebook.com/reel/123456789", "https://www.facebook.com/reel/123456789"],
  ] as const)("shares the selected %s video URL, not its caption or card", async (source, url, expected) => {
    await shareSelectedVideo({ source, url, title: "Caption" });
    expect(share).toHaveBeenCalledWith({ url: expected });
  });
  it("copies the selected video URL when native sharing fails rather than swallowing the failure", async () => {
    share.mockRejectedValue(new Error("Sharing unavailable"));
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share, clipboard: { writeText } });
    expect((await shareSelectedVideo({ source: "youtube", url: "https://youtu.be/dQw4w9WgXcQ" })).reason).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("https://youtu.be/dQw4w9WgXcQ");
  });
});
