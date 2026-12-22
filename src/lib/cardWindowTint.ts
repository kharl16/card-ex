import { supabase } from "@/integrations/supabase/client";
import { getActiveTheme, type CardTheme, type ThemeVariant } from "./theme";
import type { Json } from "@/integrations/supabase/types";

export const WINDOW_TINTS = [
  { name: "Obsidian Black", color: "#010309" },
  { name: "Midnight Charcoal", color: "#171B22" },
  { name: "Sapphire Blue", color: "#101B35" },
  { name: "Emerald Green", color: "#102820" },
  { name: "Royal Plum", color: "#26152F" },
  { name: "Burgundy Wine", color: "#30151E" },
  { name: "Rosewood", color: "#322027" },
  { name: "Copper Bronze", color: "#302218" },
  { name: "Champagne Taupe", color: "#302C24" },
  { name: "Ocean Teal", color: "#102A30" },
  { name: "Slate Steel", color: "#232C38" },
  { name: "Midnight Indigo", color: "#1A1938" },
] as const;

export function withWindowTint(original: CardTheme, color: string): CardTheme {
  if (color !== "original" && !/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Please choose a valid color.");
  const active = original.activeVariant || "A";
  const effective = getActiveTheme(original);
  const baseline = effective.originalBackgroundTint || effective.background;
  const chosen = color === "original" ? baseline : color;
  const apply = (value: ThemeVariant): ThemeVariant => {
    // Keep each scope's original stops once; never replace them with a later tint.
    // Older already-tinted themes have no recoverable gradient baseline.
    const gradient = value.originalBackgroundGradient ?? (
      value.backgroundType === "gradient" && !value.windowTint ? {
        gradientStart: value.gradientStart,
        gradientEnd: value.gradientEnd,
        gradientDirection: value.gradientDirection,
      } : undefined
    );
    return {
      ...value, originalBackgroundTint: baseline, background: chosen,
      windowTint: color === "original" ? undefined : chosen,
      ...(gradient ? { originalBackgroundGradient: gradient } : {}),
      ...(value.backgroundType === "gradient"
        ? color === "original" && gradient
          ? gradient
          : { gradientStart: chosen, gradientEnd: chosen }
        : {}),
    };
  };
  const result = { ...original, ...apply(original) };
  if (original.variants?.[active]) {
    result.variants = { ...original.variants, [active]: apply(original.variants[active]) };
  }
  return result;
}

export async function saveCardWindowTint(cardId: string, ownerId: string, userId: string, color: string) {
  if (!userId || userId !== ownerId) throw new Error("Only the card owner can change this tint.");
  if (color !== "original" && !/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Please choose a valid color.");
  const { data, error } = await supabase.from("cards").select("theme").eq("id", cardId).eq("user_id", userId).single();
  if (error) throw error;
  if (!data) throw new Error("Your card could not be loaded. Please try again.");
  const theme = withWindowTint((data.theme || {}) as unknown as CardTheme, color);
  const { data: saved, error: saveError } = await supabase.from("cards").update({ theme: theme as unknown as Json })
    .eq("id", cardId).eq("user_id", userId).select("*").single();
  if (saveError) throw saveError;
  if (!saved) throw new Error("The saved tint could not be confirmed. Please try again.");
  return saved;
}