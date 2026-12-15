import { supabase } from "@/integrations/supabase/client";
import { buildCardSnapshot } from "@/lib/cardSnapshot";
import type { CardTemplate } from "@/hooks/useTemplates";
import type { Tables } from "@/integrations/supabase/types";

export async function applyLayoutToOwnedCards(template: CardTemplate, userId: string, keepCover = true) {
  if (!userId) throw new Error("Sign in to apply a layout.");
  const { data, error } = await supabase.rpc("apply_owned_card_layout", {
    p_template_id: template.id,
    p_keep_cover: keepCover,
  });
  if (error) throw error;
  if (!data) throw new Error("No cards were updated.");
  return data;
}

export async function updateOwnedLayout(template: CardTemplate, card: Tables<"cards">, userId: string) {
  if (!userId || template.owner_id !== userId || card.user_id !== userId) {
    throw new Error("Choose your own layout and source card.");
  }
  const { data, error } = await supabase.rpc("update_owned_card_layout", {
    p_template_id: template.id,
    p_source_card_id: card.id,
    p_layout_data: buildCardSnapshot(card) as unknown as Tables<"card_templates">["layout_data"],
  });
  if (error) throw error;
  return data ?? 0;
}
