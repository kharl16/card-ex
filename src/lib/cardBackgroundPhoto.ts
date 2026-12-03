import type { CardTheme } from "./theme";

/** Industry covers are already hosted photographs; reuse the exact scene, not a generic backdrop. */
export function getCardBackgroundPhoto(theme: CardTheme, coverUrl?: string | null): string | null {
  if (theme.backgroundType === "photo") return theme.backgroundPhotoUrl || coverUrl || null;
  if (coverUrl && /\/template-(automotive|real_estate|medical|dental|pet_care|finance|fitness|beauty|legal|events|consulting)\.webp(?:\?.*)?$/.test(coverUrl)) {
    return coverUrl;
  }
  return null;
}