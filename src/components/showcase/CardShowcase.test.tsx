import { render, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShowcaseCategory } from "@/lib/showcase";

const observed = vi.hoisted(() => ({ classic: vi.fn(), immersive: vi.fn(), covers: vi.fn() }));
vi.mock("@/hooks/useGlobalCoverPhotos", () => ({ useGlobalCoverPhotos: observed.covers }));
vi.mock("@/hooks/useGlobalVideos", () => ({
  useGlobalVideos: () => [
    { url: "https://example.com/global-cover.jpg", source: "unknown", mediaType: "image" },
    { url: "https://youtu.be/ccccccccccc", source: "youtube", order: 10000 },
  ],
}));
vi.mock("@/components/showcase/ClassicShowcase", () => ({
  default: (props: { categories: ShowcaseCategory[] }) => { observed.classic(props); return null; },
}));
vi.mock("@/components/showcase/ImmersiveShowcase", () => ({
  default: (props: { categories: ShowcaseCategory[] }) => { observed.immersive(props); return null; },
}));
vi.mock("@/components/showcase/ShowcaseScrollCue", () => ({ default: () => null }));

import CardShowcase from "./CardShowcase";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Global Cover Photos separation", () => {
  it.each(["carousel", "immersive"])("excludes cover photos in %s mode and preserves member videos", (mode) => {
    render(<CardShowcase card={{
      showcase_display_mode: mode,
      video_items: [
        { url: "https://youtu.be/aaaaaaaaaaa", source: "youtube", order: 8 },
        { url: "https://youtu.be/bbbbbbbbbbb", source: "youtube", order: 2 },
      ],
    }} />);
    const renderer = mode === "carousel" ? observed.classic : observed.immersive;
    expect(renderer).toHaveBeenCalled();
    const props = renderer.mock.calls[0]?.[0] as { categories: ShowcaseCategory[] };
    expect(props.categories.find((category) => category.key === "videos")?.videos.map((v) => v.url)).toEqual([
      "https://youtu.be/aaaaaaaaaaa",
      "https://youtu.be/bbbbbbbbbbb",
      "https://youtu.be/ccccccccccc",
    ]);
    expect(observed.covers).not.toHaveBeenCalled();
  });
});