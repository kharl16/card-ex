import { supabase } from "@/integrations/supabase/client";
import { buildTemplateDesignUpdate } from "@/lib/templateApplication";
import { buildCardSnapshot } from "@/lib/cardSnapshot";
import type { CardTemplate } from "@/hooks/useTemplates";
import type { Tables } from "@/integrations/supabase/types";

export async function applyLayoutToOwnedCards(template: CardTemplate, userId: string) {
  if (!userId) throw new Error("Sign in to apply a layout.");
  const { data, error } = await supabase.from("cards").update({
    ...buildTemplateDesignUpdate(template.layout_data),
    linked_template_id: template.id,
  }).eq("user_id", userId).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("No cards were updated.");
  return data.length;
}

export async function updateOwnedLayout(template: CardTemplate, card: Tables<"cards">, userId: string) {
  if (!userId || template.owner_id !== userId || card.user_id !== userId) throw new Error("Choose your own layout and source card.");
  const { error } = await supabase.from("card_templates").update({
    layout_data: buildCardSnapshot(card) as unknown as Tables<"card_templates">["layout_data"],
  }).eq("id", template.id).eq("owner_id", userId).select("id").single();
  if (error) throw error;
}