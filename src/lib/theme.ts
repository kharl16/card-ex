import type { AmbientThemeId } from "./ambientThemes";

// Product image stored in cards.product_images JSONB column
export interface CardProductImage {
  image_url: string;
  alt_text?: string | null;
  description?: string | null;
  sort_order?: number | null;
}

// QR Settings interface
export interface QRSettings {
  pattern?: string;
  eyeStyle?: string;
  darkColor?: string;
  lightColor?: string;
  useGradient?: boolean;
  gradientColor1?: string;
  gradientColor2?: string;
  gradientType?: string;
  logoUrl?: string;
  logoPosition?: string;
  logoOpacity?: number;
  frameEnabled?: boolean;
  frameStyle?: string;
  frameColor?: string;
  frameWidth?: number;
  frameBorderRadius?: number;
  framePadding?: number;
  frameShadow?: string;
}

// Theme variant for A/B testing
export interface ThemeVariant {
  primary: string;
  background: string;
  text: string;
  accent?: string;
  buttonColor?: string;
  /** Opt-in coordinated card colors stored with a layout's complete theme. */
  layoutPalette?: string;
  backgroundType?: "solid" | "gradient" | "pattern" | "photo";
  backgroundPhotoUrl?: string;
  gradientStart?: string;
  gradientEnd?: string;
  gradientDirection?: string;
  patternType?: string;
  patternColor?: string;
  patternOpacity?: number;
  font?: string;
  carouselSpeed?: number;
  qr?: QRSettings;
  avatarDisplayMode?: "contain" | "cover";
  logoDisplayMode?: "contain" | "cover";
  // New carousel settings
  carouselSpeedMs?: number;
  carouselMode?: "roulette" | "ring3d" | "flat";
  carouselDepth?: "soft" | "medium" | "strong";
  carouselAutoPlay?: boolean;
  carouselSpotlight?: boolean;
  showLocatorButton?: boolean;
  /** Show the glamorous photographic background behind the Bio block. Defaults to true. */
  showBioBackground?: boolean;
  /** Optional layered page ambience. Missing values intentionally mean Classic Minimal. */
  ambientTheme?: AmbientThemeId;
  /** Optional opaque glass tint, independent of ambience and uploaded photos. */
  windowTint?: string;
  /** Original layout background retained for the tint reset choice. */
  originalBackgroundTint?: string;
  /** Original gradient retained before trying a window tint. */
  originalBackgroundGradient?: {
    gradientStart?: string;
    gradientEnd?: string;
    gradientDirection?: string;
  };
  /** Personal dashboard preference; stripped from templates and duplicated cards. */
  dashboardThemeSync?: boolean;
}

// Full card theme with A/B variants
export interface CardTheme extends ThemeVariant {
  /** Per-card layout preference, not part of reusable template snapshots. */
  layoutKeepCover?: boolean;
  baseMode?: "light" | "dark";
  mode?: "light" | "dark";
  activeVariant?: "A" | "B";
  variants?: {
    A?: ThemeVariant;
    B?: ThemeVariant;
  };
  teamPresetName?: string;
  teamLocked?: boolean;
}

// Light mode defaults – clean, modern, very legible (good for generic/light cards)
export const LIGHT_MODE_DEFAULTS: ThemeVariant = {
  primary: "#2563EB", // Rich blue for headings / key accents
  background: "#F9FAFB", // Soft off-white
  text: "#0F172A", // Almost-black for strong contrast
  accent: "#F97316", // Warm accent for CTAs / highlights
  buttonColor: "#2563EB", // Solid, trusted blue for buttons
  backgroundType: "gradient",
  gradientStart: "#EEF2FF", // Very subtle blue/lilac tint
  gradientEnd: "#E0F2FE", // Soft sky tint
  gradientDirection: "to-br",
};

// Dark mode defaults – elegant, general-purpose dark card style
export const DARK_MODE_DEFAULTS: ThemeVariant = {
  primary: "#FACC15", // Gold primary
  background: "#010309", // Near-black
  text: "#F9FAFB", // Off-white text
  accent: "#38BDF8", // Cool cyan accent (links / secondary CTAs)
  buttonColor: "#FACC15", // Gold button stands out on dark
  backgroundType: "gradient",
  gradientStart: "#010309", // Deep ink
  gradientEnd: "#0a0f1a", // Dark navy
  gradientDirection: "to-b",
};

// Card-Ex MLM Gold default theme
// Variant A = Signature Gold (brand core)
// Variant B = Platinum Gold (subtle premium variation)
export const DEFAULT_THEME: CardTheme = {
  primary: "#FACC15",
  background: "#010309",
  text: "#F9FAFB",
  accent: "#22C55E", // Green accent for "growth / success" CTAs
  buttonColor: "#FACC15",
  backgroundType: "gradient",
  gradientStart: "#010309",
  gradientEnd: "#0a0f1a",
  gradientDirection: "to-b",
  baseMode: "dark",
  mode: "dark",
  activeVariant: "A",
  font: "Inter",
  variants: {
    // A: Signature Gold – your hero Card-Ex look
    A: {
      primary: "#FACC15", // Gold
      background: "#010309", // Deeper ink
      text: "#F9FAFB",
      accent: "#22C55E", // Green accent – good for "Join / Sign up"
      buttonColor: "#FACC15",
      backgroundType: "gradient",
      gradientStart: "#010309",
      gradientEnd: "#0a0f1a",
      gradientDirection: "to-b",
      font: "Inter",
      patternType: "none",
      patternOpacity: 0,
      carouselSpeed: 1.0,
    },

    // B: Platinum Gold – a cooler, slightly more "tech" variation
    B: {
      primary: "#E5E7EB", // Soft platinum/silver for headings
      background: "#010309",
      text: "#F9FAFB",
      accent: "#FACC15", // Gold becomes the accent pop
      buttonColor: "#FACC15",
      backgroundType: "gradient",
      gradientStart: "#010309",
      gradientEnd: "#0d1222", // Slightly cooler/navy end
      gradientDirection: "to-b",
      font: "Inter",
      patternType: "diagonal-stripes", // Very subtle gold pattern
      patternColor: "rgba(250, 204, 21, 0.12)",
      patternOpacity: 0.12,
      carouselSpeed: 1.0,
    },
  },
};

// Helper: Get the active theme variant merged with base theme
export function getActiveTheme(theme: CardTheme | null | undefined): CardTheme {
  if (!theme) return DEFAULT_THEME;

  const activeVariant = theme.activeVariant || "A";
  const variant = theme.variants?.[activeVariant];

  // Never invent A/B variants: a second resolution would overwrite saved colors.
  if (!variant) return { ...DEFAULT_THEME, ...theme, variants: theme.variants };

  return {
    ...theme,
    ...variant,
    activeVariant,
    variants: theme.variants,
  };
}

// Helper: Initialize variants if they don't exist
export function initializeVariants(theme: CardTheme): CardTheme {
  if (theme.variants?.A && theme.variants?.B) return theme;

  const baseVariant: ThemeVariant = {
    primary: theme.primary,
    background: theme.background,
    text: theme.text,
    accent: theme.accent,
    buttonColor: theme.buttonColor,
    layoutPalette: theme.layoutPalette,
    backgroundType: theme.backgroundType,
    backgroundPhotoUrl: theme.backgroundPhotoUrl,
    gradientStart: theme.gradientStart,
    gradientEnd: theme.gradientEnd,
    gradientDirection: theme.gradientDirection,
    patternType: theme.patternType,
    patternColor: theme.patternColor,
    patternOpacity: theme.patternOpacity,
    font: theme.font,
    carouselSpeed: theme.carouselSpeed,
    qr: theme.qr,
    avatarDisplayMode: theme.avatarDisplayMode,
    logoDisplayMode: theme.logoDisplayMode,
  };

  return {
    ...theme,
    activeVariant: theme.activeVariant || "A",
    variants: {
      A: theme.variants?.A || { ...baseVariant },
      B: theme.variants?.B || { ...baseVariant },
    },
  };
}

// Helper: Update a specific variant
export function updateVariant(
  theme: CardTheme,
  variant: "A" | "B",
  updates: Partial<ThemeVariant>
): CardTheme {
  const initialized = initializeVariants(theme);

  return {
    ...initialized,
    variants: {
      ...initialized.variants,
      [variant]: {
        ...initialized.variants?.[variant],
        ...updates,
      },
    },
  };
}

// Helper: Switch active variant
export function switchVariant(theme: CardTheme, variant: "A" | "B"): CardTheme {
  return {
    ...theme,
    activeVariant: variant,
  };
}
