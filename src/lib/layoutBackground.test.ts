import { describe, expect, it } from "vitest";
import { applyTemplateBackground } from "./layoutBackground";
import { getCardBackgroundPhoto } from "./cardBackgroundPhoto";

describe("applyTemplateBackground", () => {
  it("makes the card use the uploaded photo and keeps other theme values", () => {
    const out = applyTemplateBackground({ theme: { primary: "#d4af37", backgroundType: "pattern" }, x: 1 }, "https://cdn/bg.jpg");
    expect(out.x).toBe(1);
    expect(out.theme).toMatchObject({ primary: "#d4af37", backgroundType: "photo", backgroundPhotoUrl: "https://cdn/bg.jpg" });
    expect(getCardBackgroundPhoto(out.theme as never, "https://cdn/cover.jpg")).toBe("https://cdn/bg.jpg");
  });
  it("clearing restores the earlier background style", () => {
    const set = applyTemplateBackground({ theme: { backgroundType: "pattern" } }, "u");
    const cleared = applyTemplateBackground(set, null);
    expect(cleared.theme).toEqual({ backgroundType: "pattern" });
  });
});
