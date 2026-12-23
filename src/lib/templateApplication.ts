import type { TablesUpdate } from "@/integrations/supabase/types";
import type { CardSnapshot } from "@/lib/cardSnapshot";
import { resolveTemplateThemeBackground } from "@/lib/cardBackgroundPhoto";

/** Preserve rotating avatar and logo photos on layout changes; only touch rotating covers when replacing the cover. */
export function mergeTemplateImageCarousels(
  existing: Record<string, unknown> | null | undefined,
  incoming: Record<string, unknown> | null | undefined,
  keepCover: boolean,
): Record<string, unknown> | null {
  if (keepCover) return existing ?? null;
  const next: Record<string, unknown> = existing && typeof existing === "object" ? { ...existing } : {};
  if (incoming && typeof incoming === "object" && "cover" in incoming && incoming.cover != null) {
    next.cover = incoming.cover;
  } else {
    delete next.cover;
  }
  return Object.keys(next).length ? next : null;
}

/** Deliberate design-only allowlist: never copy identity, contact or account fields.
 * The logo is left out on purpose: a card keeps its own logo (see fillMissingLogo). */
export function buildTemplateDesignUpdate(
  snapshot: CardSnapshot,
  keepCover = false,
  existingImageCarousels?: Record<string, unknown> | null,
): TablesUpdate<"cards"> {
  const resolvedTheme = resolveTemplateThemeBackground(snapshot.theme, snapshot.cover_url);
  return {
    theme: { ...resolvedTheme, layoutKeepCover: keepCover } as TablesUpdate<"cards">["theme"],
    ...(!keepCover
      ? {
          cover_url: snapshot.cover_url ?? null,
          image_carousels: mergeTemplateImageCarousels(
            existingImageCarousels,
            snapshot.image_carousels,
            false,
          ) as TablesUpdate<"cards">["image_carousels"],
        }
      : {}),
    carousel_enabled: snapshot.carousel_enabled ?? true,
    carousel_settings: snapshot.carousel_settings as TablesUpdate<"cards">["carousel_settings"],
    product_images: (snapshot.product_images ?? []).map(image => ({ ...image })),
    package_images: (snapshot.package_images ?? []).map(image => ({ ...image })),
    testimony_images: (snapshot.testimony_images ?? []).map(image => ({ ...image })),
    video_items: snapshot.video_items ?? [],
    brochure_images: (snapshot.brochure_images ?? []).map(image => ({ ...image })),
    showcase_display_mode: snapshot.showcase_display_mode ?? "immersive",
    show_daily_quote: snapshot.show_daily_quote ?? false,
    show_referral_earnings: snapshot.show_referral_earnings ?? false,
  };
}