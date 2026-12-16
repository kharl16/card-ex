import { supabase } from "@/integrations/supabase/client";

export interface LayoutBackup {
  layoutName: string | null;
  isRedo: boolean;
  createdAt: string;
}

// The generated database types lag behind new tables/functions, so these calls are cast.
const db = supabase as any;

/** The saved "before" design for a card, if a layout was applied to it. */
export async function getLayoutBackup(cardId: string): Promise<LayoutBackup | null> {
  const { data, error } = await db
    .from("card_layout_backups")
    .select("layout_name, is_redo, created_at")
    .eq("card_id", cardId)
    .maybeSingle();
  if (error) throw error;
  return data ? { layoutName: data.layout_name, isRedo: data.is_redo, createdAt: data.created_at } : null;
}

/** Copies each targeted card's current design server-side before a layout replaces it. */
export async function backupCardLayouts(target: { cardId: string; userId: string; allOwned: boolean }, layoutName: string): Promise<string[]> {
  let ids = [target.cardId];
  if (target.allOwned) {
    const { data, error } = await supabase.from("cards").select("id").eq("user_id", target.userId);
    if (error) throw error;
    ids = (data ?? []).map(row => row.id);
  }
  const { data, error } = await db.rpc("save_card_layout_backups", { p_card_ids: ids, p_layout_name: layoutName });
  if (error) throw error;
  if (!data) throw new Error("Could not save a copy of the current design.");
  return ids;
}

/** A layout's logo fills only cards that have none; an owner's own logo is never replaced. */
export async function fillMissingLogo(cardIds: string[], logoUrl: string | null | undefined) {
  if (!logoUrl || !cardIds.length) return;
  const { error } = await supabase.from("cards").update({ logo_url: logoUrl }).in("id", cardIds).is("logo_url", null);
  if (error) console.error("[layoutBackup] logo fill failed:", error);
}

/** Swaps the card with its saved design; the replaced design becomes the next undo/redo copy. */
export async function undoCardLayout(cardId: string) {
  const { data, error } = await db.rpc("undo_card_layout", { p_card_id: cardId });
  if (error) throw error;
  if (!Array.isArray(data) || !data.length) throw new Error("Nothing to undo.");
  return data[0];
}
