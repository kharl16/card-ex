import type { CardTheme } from "./theme";

const INDUSTRY_COVER_RE =
  /\/template-(automotive|real_estate|medical|dental|pet_care|finance|fitness|beauty|legal|events|consulting)\.webp(?:\?.*)?$/;

export function isIndustryCoverUrl(url?: string | null): url is string {
  return !!url && INDUSTRY_COVER_RE.test(url);
}

/** Resolve an industry layout's photographic scene into theme so keeping a card's cover still keeps the scene. */
export function resolveTemplateThemeBackground<T extends Record<string, any>>(
  theme: T | null | undefined,
  coverUrl?: string | null,
): T {
  const base = (theme ?? {}) as T;
  if (base.backgroundType === "photo" || !isIndustryCoverUrl(coverUrl)) return { ...base };
  const patch = { backgroundType: "photo" as const, backgroundPhotoUrl: coverUrl };
  return {
    ...base,
    ...patch,
    ...(base.variants && typeof base.variants === "object"
      ? {
          variants: {
            ...base.variants,
            ...(base.variants.A ? { A: { ...base.variants.A, ...patch } } : {}),
            ...(base.variants.B ? { B: { ...base.variants.B, ...patch } } : {}),
          },
        }
      : {}),
  };
}

/** Industry covers are already hosted photographs; reuse the exact scene, not a generic backdrop. */
export function getCardBackgroundPhoto(theme: CardTheme, coverUrl?: string | null): string | null {
  if (theme.backgroundType === "photo") return theme.backgroundPhotoUrl || coverUrl || null;
  if (isIndustryCoverUrl(coverUrl)) return coverUrl;
  return null;
}