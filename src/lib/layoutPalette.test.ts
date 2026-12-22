import { describe, expect, it } from "vitest";
import templates from "./__fixtures__/industryTemplates.json";
import { INDUSTRY_PALETTES, getLayoutPaletteStyle, withIndustryPalette } from "./layoutPalette";
import { buildTemplateDesignUpdate } from "./templateApplication";
import { getActiveTheme, initializeVariants, type CardTheme } from "./theme";
import type { CardSnapshot } from "./cardSnapshot";

function luminance(hex: string) {
  const rgb = hex.match(/[a-f\d]{2}/gi)!.map(c => parseInt(c, 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function contrast(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe("coordinated layouts", () => {
  for (const [industry, palette] of Object.entries(INDUSTRY_PALETTES)) {
    it(`${industry}: saves coordinated readable text, borders and a high-contrast QR`, () => {
      const snapshot = templates.find(t => t.category === industry)!.layout_data;
      const theme = snapshot.theme;
      expect(theme.layoutPalette).toBe(palette.name);
      expect(theme.primary).toBe(palette.primary);
      expect(theme.text).toBe(palette.text);
      expect(contrast(theme.text, theme.background)).toBeGreaterThanOrEqual(7);
      expect(contrast(theme.primary, theme.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(theme.qr.darkColor, theme.qr.lightColor)).toBeGreaterThanOrEqual(7);
      expect(theme.qr.frameColor).toBe(theme.primary);
      expect(theme.qr.useGradient).toBe(false);
      const update = buildTemplateDesignUpdate(snapshot as unknown as CardSnapshot, true);
      expect(update.theme).toMatchObject(theme);
      expect(update).not.toHaveProperty("cover_url");
      expect(update).not.toHaveProperty("logo_url");
      expect(update).not.toHaveProperty("avatar_url");
      expect(update).not.toHaveProperty("full_name");
      expect(getLayoutPaletteStyle(theme as CardTheme)["--glass-border" as keyof ReturnType<typeof getLayoutPaletteStyle>]).toContain("0.48");
    });
  }
  it("keeps legacy cards' global tokens unchanged", () => {
    expect(getLayoutPaletteStyle({ primary: "#D4AF37", text: "#F8F8F8", background: "#010309" })).toEqual({});
  });
  it("keeps saved palette colors when the public page resolves the theme twice", () => {
    const saved = withIndustryPalette({ primary: "#D4AF37", text: "#FFFFFF", background: "#010309" }, "beauty");
    const once = getActiveTheme(saved);
    expect(getActiveTheme(once)).toEqual(once);
    expect(getActiveTheme(once).primary).toBe(INDUSTRY_PALETTES.beauty.primary);
    expect(once.variants).toBeUndefined();
  });
  it("retains QR geometry, photo background and both variant choices", () => {
    const base: CardTheme = { primary: "#D4AF37", text: "#FFFFFF", background: "#010309", backgroundType: "photo", backgroundPhotoUrl: "scene.jpg", ambientTheme: "emerald", qr: { pattern: "dots", logoUrl: "qr-logo.png", framePadding: 16 } };
    const result = withIndustryPalette(initializeVariants(base), "events");
    expect(result).toMatchObject({ backgroundPhotoUrl: "scene.jpg", ambientTheme: "emerald", qr: { pattern: "dots", logoUrl: "qr-logo.png", framePadding: 16 } });
    for (const activeVariant of ["A", "B"] as const) {
      expect(getActiveTheme({ ...result, activeVariant }).primary).toBe(INDUSTRY_PALETTES.events.primary);
    }
    expect(initializeVariants(withIndustryPalette(base, "events")).variants?.A?.layoutPalette).toBe("Amethyst Royale");
  });
  it("avoids installing invalid color tokens", () => {
    expect(getLayoutPaletteStyle({ layoutPalette: "Custom", primary: "bad", text: "#FFFFFF", background: "#010309" })).toEqual({});
  });
});