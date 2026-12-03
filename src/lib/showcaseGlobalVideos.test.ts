import { describe, it, expect } from "vitest";
import { buildShowcaseCategories } from "./showcase";
import { mergeCarouselSettings } from "./carouselTypes";

describe("global videos", () => {
  it("appear on a card with no videos of its own", () => {
    const cats = buildShowcaseCategories({}, mergeCarouselSettings(null), {
      videos: [{ url: "https://youtu.be/abcdefghijk", source: "youtube" }],
    });
    expect(cats.find((c) => c.key === "videos")?.count).toBe(1);
  });
  it("keeps the complete Global sequence even when a member has its own copy", () => {
    const own = { url: "https://youtu.be/aaaaaaaaaaa", source: "youtube" };
    const cats = buildShowcaseCategories({ video_items: [own] }, mergeCarouselSettings(null), {
      videos: [{ url: "https://youtu.be/bbbbbbbbbbb", source: "youtube" }, own as any],
    });
    const v = cats.find((c) => c.key === "videos")?.videos.map((x) => x.url);
    expect(v).toEqual(["https://youtu.be/aaaaaaaaaaa", "https://youtu.be/bbbbbbbbbbb", "https://youtu.be/aaaaaaaaaaa"]);
  });

  it("never includes global cover photos in a card's Videos category", () => {
    const own = { url: "https://youtu.be/aaaaaaaaaaa", source: "youtube" as const };
    const cover = {
      url: "https://example.com/cover.jpg",
      thumbnail: "https://example.com/cover-preview.jpg",
      source: "unknown" as const,
      mediaType: "image" as const,
    };
    const globalVideo = { url: "https://youtu.be/bbbbbbbbbbb", source: "youtube" as const };
    const cats = buildShowcaseCategories({ video_items: [own] }, mergeCarouselSettings(null), {
      videos: [cover, globalVideo],
    });
    const category = cats.find((c) => c.key === "videos");
    expect(category?.videos.map((v) => v.url)).toEqual([own.url, globalVideo.url]);
    expect(category?.count).toBe(2);
  });

  it("does not show the Videos carousel when only global cover photos exist", () => {
    const cover = {
      url: "https://example.com/cover.jpg",
      source: "unknown" as const,
      mediaType: "image" as const,
    };
    const cats = buildShowcaseCategories({}, mergeCarouselSettings(null), { videos: [cover] });
    expect(cats.find((c) => c.key === "videos")?.isVisible).toBe(false);
    expect(cats.find((c) => c.key === "videos")?.count).toBe(0);
  });

  it("preserves member order and rebases independent Global indices for both renderers", () => {
    const own = [
      { url: "https://youtu.be/aaaaaaaaaaa", source: "youtube" as const, order: 8 },
      { url: "https://youtu.be/bbbbbbbbbbb", source: "youtube" as const, order: 2 },
    ];
    const globals = [
      { url: "https://example.com/cover-1.jpg", source: "unknown" as const, mediaType: "image" as const, order: 10000 },
      { url: "https://example.com/cover-2.jpg", source: "unknown" as const, mediaType: "image" as const, order: 10001 },
      { url: "https://youtu.be/ccccccccccc", source: "youtube" as const, order: 10000 },
      { url: "https://youtu.be/ddddddddddd", source: "youtube" as const, order: 10001 },
    ];
    const cats = buildShowcaseCategories({ video_items: own }, mergeCarouselSettings(null), { videos: globals });
    const videos = cats.find((c) => c.key === "videos")?.videos ?? [];
    const expected = [...own, ...globals.slice(2)].map((v) => v.url);
    expect(videos.map((v) => v.url)).toEqual(expected);
    expect([...videos].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((v) => v.url)).toEqual(expected);
    expect(own.map((v) => v.order)).toEqual([8, 2]);
  });
});
