import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export interface CardBranding {
  title: string;
  subtitle: string;
  description: string;
}

export function canEditCardBranding(ownerId: string, userId?: string): boolean {
  return Boolean(userId && ownerId === userId);
}

export async function saveCardBranding(cardId: string, ownerId: string, userId: string, branding: CardBranding) {
  if (!canEditCardBranding(ownerId, userId)) throw new Error("Only the card owner can edit this branding.");
  const { data, error } = await supabase.from("cards").update({
    title: branding.title.trim() || null,
    company: branding.subtitle.trim() || null,
    bio: branding.description.trim() || null,
  }).eq("id", cardId).eq("user_id", userId).select("*").single();
  if (error) throw error;
  return data as Tables<"cards">;
}