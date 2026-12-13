import { supabase } from "@/integrations/supabase/client";
import { isAmbientThemeId, withAmbientTheme, type AmbientThemeId } from "./ambientThemes";
import type { CardTheme } from "./theme";
import type { Json } from "@/integrations/supabase/types";

/** Only change ambience; preserve the latest saved design, including its active variant. */
export async function saveCardAmbientTheme(cardId: string, ownerId: string, userId: string, choice: AmbientThemeId) {
  if (!userId || userId !== ownerId) throw new Error("Only the card owner can change this theme.");
  if (!isAmbientThemeId(choice)) throw new Error("Please choose one of the available themes.");
  const { data: current, error: readError } = await supabase.from("cards")
    .select("theme").eq("id", cardId).eq("user_id", userId).single();
  if (readError) throw readError;
  if (!current) throw new Error("Your card could not be loaded. Please try again.");
  const original = (current.theme && typeof current.theme === "object" && !Array.isArray(current.theme)
    ? current.theme : {}) as unknown as CardTheme;
  const theme = withAmbientTheme(original, choice);
  const active = original.activeVariant || "A";
  if (original.variants?.[active]) {
    theme.variants = { ...original.variants, [active]: withAmbientTheme(original.variants[active], choice) };
  }
  const { data: saved, error } = await supabase.from("cards")
    .update({ theme: theme as unknown as Json }).eq("id", cardId).eq("user_id", userId).select("*").single();
  if (error) throw error;
  if (!saved) throw new Error("The saved theme could not be confirmed. Please try again.");
  return saved;
}