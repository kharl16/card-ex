import type { CSSProperties } from "react";
import { toHslTriplet } from "./color";
import type { CardTheme } from "./theme";

/** Bright metallic outlines/readable text; deeper ink keeps QR contrast on white. */
export const INDUSTRY_PALETTES = {
  automotive: { name: "Ice Platinum", primary: "#B8D9EE", text: "#EDF5FB", ink: "#193B52" },
  real_estate: { name: "Emerald Estate", primary: "#89D4B3", text: "#ECF8F2", ink: "#164734" },
  medical: { name: "Aqua Serenity", primary: "#8CD8D2", text: "#ECF9F8", ink: "#174A48" },
  dental: { name: "Pearl Blue", primary: "#ADDCEC", text: "#EFF8FB", ink: "#214656" },
  pet_care: { name: "Sage Silver", primary: "#C0D99C", text: "#F3F8EA", ink: "#354A21" },
  finance: { name: "Jade Reserve", primary: "#88C9AA", text: "#EEF8F2", ink: "#19452F" },
  fitness: { name: "Copper Energy", primary: "#E6A38F", text: "#FFF0EA", ink: "#653225" },
  beauty: { name: "Rose Champagne", primary: "#E8B5C7", text: "#FFF0F5", ink: "#5C2D40" },
  legal: { name: "Sterling Authority", primary: "#C3CCD9", text: "#F0F3F9", ink: "#303E53" },
  events: { name: "Amethyst Royale", primary: "#CCB1EE", text: "#F7F0FF", ink: "#493067" },
  consulting: { name: "Champagne Olive", primary: "#D7CEA2", text: "#FAF7EB", ink: "#4D4828" },
} as const;

/** Saved inside the snapshot, so single/bulk apply, linked updates and Undo agree. */
export function withIndustryPalette(theme: CardTheme, industry: keyof typeof INDUSTRY_PALETTES): CardTheme {
  const palette = INDUSTRY_PALETTES[industry];
  const decorate = (variant: CardTheme) => ({
    ...variant,
    layoutPalette: palette.name,
    primary: palette.primary,
    accent: palette.primary,
    buttonColor: palette.primary,
    text: palette.text,
    qr: { ...variant.qr, darkColor: palette.ink, lightColor: "#FFFFFF", useGradient: false,
      frameEnabled: true, frameColor: palette.primary },
  });
  return { ...decorate(theme), ...(theme.variants ? { variants: {
    ...theme.variants,
    ...(theme.variants.A ? { A: decorate(theme.variants.A) } : {}),
    ...(theme.variants.B ? { B: decorate(theme.variants.B) } : {}),
  } } : {}) };
}

/** Scope semantic colors to the card; app controls and older designs stay unchanged. */
export function getLayoutPaletteStyle(theme: CardTheme): CSSProperties {
  if (!theme.layoutPalette) return {};
  const primary = toHslTriplet(theme.primary);
  const text = toHslTriplet(theme.text);
  const background = toHslTriplet(theme.background);
  if (!primary || !text || !background) return {};
  return {
    "--primary": primary,
    "--primary-foreground": background,
    "--gold": primary,
    "--gold-subtle": primary,
    "--gold-hover": primary,
    "--layout-sweep": primary,
    "--layout-sweep-highlight": text,
    "--foreground": text,
    "--card-foreground": text,
    "--muted-foreground": text,
    "--border": primary,
    "--ring": primary,
    "--glass-border": `hsl(${primary} / 0.48)`,
    "--glass-border-highlight": `hsl(${primary} / 0.65)`,
    "--glass-bg": `linear-gradient(145deg, hsl(${background} / 0.85), hsl(${background} / 0.7))`,
    "--glass-bg-solid": `hsl(${background} / 0.85)`,
    "--glass-inner-glow": `inset 0 1px 1px hsl(${primary} / 0.18), inset 0 0 30px hsl(${primary} / 0.06)`,
    "--glass-shadow": `0 8px 40px -6px hsl(0 0% 0% / 0.65), 0 0 0 0.5px hsl(${primary} / 0.2)`,
    "--gradient-gold": `linear-gradient(135deg, hsl(${primary}), hsl(${text}))`,
  } as CSSProperties;
}