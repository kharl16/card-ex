import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export interface CardBranding {
  title: string;
  subtitle: string;
  description: string;
}

export type CardBrandingScope = "card" | "owned" | "all";

export function canEditCardBranding(ownerId: string, userId?: string, isSuperAdmin = false): boolean {
  return Boolean(userId && (ownerId === userId || isSuperAdmin));
}

export async function saveCardBranding(
  cardId: string,
  ownerId: string,
  userId: string,
  branding: CardBranding,
  scope: CardBrandingScope = "card",
  isSuperAdmin = false,
) {
  if (!canEditCardBranding(ownerId, userId, isSuperAdmin)) {
    throw new Error("Only the card owner or a super admin can edit this branding.");
  }
  if (scope !== "card" && !isSuperAdmin) {
    throw new Error("Only the admin account can change more than one card.");
  }

  const { data, error } = await supabase.rpc("save_owned_card_branding", {
    p_card_id: cardId,
    p_title: branding.title,
    p_subtitle: branding.subtitle,
    p_description: branding.description,
    p_scope: scope,
  });
  if (error) throw error;
  const saved = (data as Tables<"cards">[] | null)?.find(card => card.id === cardId);
  if (!saved) throw new Error("The saved card could not be read back. Please refresh before trying again.");
  return saved;
}
