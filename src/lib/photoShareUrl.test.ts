import { afterEach, describe, expect, it, vi } from "vitest";
import { getPhotoShareUrl, isBrandedPhotoAvailable } from "./photoShareUrl";
import hosting from "../../vercel.json";

afterEach(() => vi.unstubAllGlobals());
describe("branded public photo links", () => {
  it("uses tagex.app/storage for public storage photos, preserving encoded paths", () => {
    expect(getPhotoShareUrl("https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/object/public/carousel-photos/member/My%20Photo.jpg"))
      .toBe("https://tagex.app/storage/carousel-photos/member/My%20Photo.jpg");
  });
  it("maps optimized previews to the original public photo", () => {
    expect(getPhotoShareUrl("https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/render/image/public/carousel-photos/a.jpg?width=600&quality=80"))
      .toBe("https://tagex.app/storage/carousel-photos/a.jpg");
  });
  it("does not expose signed or private objects through the branded proxy", () => {
    expect(getPhotoShareUrl("https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/object/sign/private/a.jpg?token=secret")).toBeNull();
    expect(getPhotoShareUrl("https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/object/authenticated/private/a.jpg")).toBeNull();
  });
  it("keeps external photo URLs and existing branded links unchanged", () => {
    expect(getPhotoShareUrl("https://tagex.app/storage/carousel-photos/a.jpg")).toBe("https://tagex.app/storage/carousel-photos/a.jpg");
    expect(getPhotoShareUrl("https://media.example/a.jpg")).toBe("https://media.example/a.jpg");
  });
  it("places a public-only external rewrite ahead of other routes", () => {
    expect(hosting.rewrites[0]).toEqual({ source: "/storage/:path*", destination: "https://lorowpouhpjjxembvwyi.supabase.co/storage/v1/object/public/:path*" });
  });
  it("accepts image responses but rejects HTML fallbacks and redirects", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, redirected: false, headers: new Headers({ "content-type": "image/jpeg" }) })
      .mockResolvedValueOnce({ ok: true, redirected: false, headers: new Headers({ "content-type": "text/html" }) })
      .mockResolvedValueOnce({ ok: true, redirected: true, headers: new Headers({ "content-type": "image/jpeg" }) });
    vi.stubGlobal("fetch", fetchMock);
    const link = "https://tagex.app/storage/carousel-photos/a.jpg";
    expect(await isBrandedPhotoAvailable(link)).toBe(true);
    expect(await isBrandedPhotoAvailable(link)).toBe(false);
    expect(await isBrandedPhotoAvailable(link)).toBe(false);
  });
});