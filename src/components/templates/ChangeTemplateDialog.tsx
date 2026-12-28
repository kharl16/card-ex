import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { TemplateGallery } from "./TemplateGallery";
import { CardTemplate, LayoutData } from "@/hooks/useTemplates";
import { Palette, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { buildTemplateDesignUpdate } from "@/lib/templateApplication";
import { Checkbox } from "@/components/ui/checkbox";
import { LayoutCoverChoice } from "./LayoutCoverChoice";
import { Button } from "@/components/ui/button";
import { LayoutUndo } from "./LayoutUndo";
import { backupCardLayouts, fillMissingLogo } from "@/lib/layoutBackup";
import { useAuth } from "@/contexts/AuthContext";

interface ChangeTemplateDialogProps {
  card: Tables<"cards">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplied: () => void;
}

/**
 * Apply a template's design + carousel content to an existing card,
 * while PRESERVING:
 *   - Personal details (names, prefix/suffix, title, company, bio, avatar)
 *   - Contact info (email, phone, website, location)
 *   - Social media (social_links JSON + card_links rows)
 *   - Slug / custom_slug / publish state / referral fields
 */
export function ChangeTemplateDialog({
  card,
  open,
  onOpenChange,
  onApplied,
}: ChangeTemplateDialogProps) {
  const [currentCard, setCurrentCard] = useState(card);
  useEffect(() => { setCurrentCard(card); }, [card]);
  const currentTheme = (currentCard.theme ?? {}) as Record<string, unknown>;
  const currentLayout = {
    id: currentCard.linked_template_id || (typeof currentTheme.layoutTemplateId === "string" ? currentTheme.layoutTemplateId : null),
    name: typeof currentTheme.layoutTemplateName === "string" ? currentTheme.layoutTemplateName : null,
  };
  const [pending, setPending] = useState<CardTemplate | null>(null);
  const [applying, setApplying] = useState(false);
  const [stayLinked, setStayLinked] = useState(true);
  const [allChosen, setAllMyCards] = useState(false);
  // Only the admin account may change more than the card in front of them.
  const { user, isPermanentSuperAdmin } = useAuth();
  const allMyCards = isPermanentSuperAdmin && allChosen;
  const [keepCover, setKeepCover] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async () => {
    if (!pending || applying) return;
    setApplying(true);
    setError(null);
    try {
      const snapshot = pending.layout_data as LayoutData;

      // Update only design + carousel content fields.
      const existingCarousels = (currentCard as { image_carousels?: Record<string, unknown> | null }).image_carousels ?? null;
      // Keep a copy of the current design first, so the change can be undone.
      const targetIds = await backupCardLayouts({ cardId: card.id, userId: card.user_id, allOwned: allMyCards }, pending.name);
      const designUpdate = (carousels: Record<string, unknown> | null) => {
        const update = buildTemplateDesignUpdate(snapshot, keepCover, carousels);
        return { ...update, theme: { ...(update.theme as Record<string, unknown>), layoutTemplateId: pending.id, layoutTemplateName: pending.name } };
      };
      let updatedCount = 0;
      if (allMyCards && !keepCover) {
        const { data: ownedCards, error: fetchError } = await supabase
          .from("cards")
          .select("id, image_carousels")
          .eq("user_id", card.user_id);
        if (fetchError) throw fetchError;
        for (const owned of ownedCards ?? []) {
          const perCardUpdate = {
            ...designUpdate(owned.image_carousels as Record<string, unknown> | null),
            linked_template_id: stayLinked ? pending.id : null,
          } as any;
          const { data: row, error: rowError } = await supabase
            .from("cards")
            .update(perCardUpdate)
            .eq("id", owned.id)
            .select("id");
          if (rowError) throw rowError;
          updatedCount += row?.length ?? 0;
        }
      } else {
        const update = {
          ...designUpdate(existingCarousels),
          linked_template_id: stayLinked ? pending.id : null,
        } as any;
        const query = supabase.from("cards").update(update);
        const { data, error } = allMyCards
          ? await query.eq("user_id", card.user_id).select("id")
          : await query.eq("id", card.id).select("id");
        if (error) throw error;
        updatedCount = data?.length ?? 0;
      }

      if (!updatedCount) throw new Error("No cards were updated.");

      await fillMissingLogo(targetIds, snapshot.logo_url);
      const n = updatedCount;
      toast.success(
        `Template "${pending.name}" applied to ${n} card${n === 1 ? "" : "s"}${stayLinked ? " and linked for automatic updates" : ""}. Personal info was kept.`,
      );
      setCurrentCard({ ...currentCard, ...designUpdate(existingCarousels), linked_template_id: stayLinked ? pending.id : null } as Tables<"cards">);
      setPending(null);
      onOpenChange(false);
      onApplied();
    } catch (err: any) {
      console.error("[ChangeTemplateDialog] apply failed:", err);
      setError("Couldn't apply this layout. Your selection is still here; please try again.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Palette className="h-5 w-5 text-primary" />
              Change Template
            </DialogTitle>
            <DialogDescription>
              Pick a new design. Your personal details, contact info, and social media links will
              stay exactly as they are — only the look and carousel content will be replaced.
            </DialogDescription>
          </DialogHeader>

          <LayoutUndo cardId={card.id} revision={currentCard} onUndone={(restored) => { if (restored) setCurrentCard(restored); onApplied(); }} />

          <div className="py-4">
            <TemplateGallery
              currentLayout={currentLayout}
              onSelectTemplate={(t) => { setPending(t); setKeepCover(true); setAllMyCards(false); setError(null); }}
              onBuildFromScratch={() => {
                toast.info("To start from scratch, edit fields directly here in the editor.");
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && !applying && setPending(null)}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Apply "{pending?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will replace your card's design, theme, and carousel content (products,
              packages, testimonies, videos). Your name, contact info, and social media links
              and company logo will be preserved. You can undo this afterwards from Layouts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <LayoutCoverChoice keepCover={keepCover} onChange={setKeepCover} currentCover={currentCard.cover_url} layoutCover={pending?.layout_data.cover_url} allCards={allMyCards} disabled={applying} />
          <div className="space-y-3">
            <label className="flex min-h-[44px] items-center gap-3 rounded-xl border border-primary/25 p-3">
              <Checkbox disabled={applying} checked={stayLinked} onCheckedChange={(v) => setStayLinked(v === true)} />
              <span className="text-sm"><b>Stay linked</b> — update automatically when this template changes</span>
            </label>
            {isPermanentSuperAdmin && <label className="flex min-h-[44px] items-center gap-3 rounded-xl border border-primary/25 p-3">
              <Checkbox disabled={applying} checked={allMyCards} onCheckedChange={(v) => setAllMyCards(v === true)} />
              <span className="text-sm"><b>{card.user_id === user?.id ? "Apply to all my cards" : "Apply to all of this owner's cards"}</b>, not just this one</span>
            </label>}
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11" disabled={applying}>Cancel</AlertDialogCancel>
            <Button className="min-h-11" onClick={handleApply} disabled={applying}>
              {applying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Apply Template
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
