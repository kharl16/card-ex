import { useEffect, useState } from "react";
import { Link2, Link2Off, UploadCloud, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { buildCardSnapshot } from "@/lib/cardSnapshot";
import type { Tables } from "@/integrations/supabase/types";

interface Props {
  card: Tables<"cards">;
  onChanged: () => void;
}

/** Shows which layout template a card follows; template owners can push this card's design to every linked card. */
export function LinkedTemplateBanner({ card, onChanged }: Props) {
  const { user, isSuperAdmin, isPermanentSuperAdmin } = useAuth();
  const templateId = card.linked_template_id;
  const [template, setTemplate] = useState<{ name: string; owner_id: string } | null>(null);
  const [linkedCount, setLinkedCount] = useState(0);
  const [busy, setBusy] = useState<"push" | "unlink" | null>(null);

  useEffect(() => {
    if (!templateId) { setTemplate(null); return; }
    supabase.from("card_templates").select("name, owner_id").eq("id", templateId).maybeSingle()
      .then(({ data }) => setTemplate(data));
    (supabase.from("cards") as any).select("id", { count: "exact", head: true }).eq("linked_template_id", templateId)
      .then(({ count }) => setLinkedCount(count ?? 0));
  }, [templateId]);

  if (!templateId || !template) return null;
  const canPush = isSuperAdmin || template.owner_id === user?.id;

  const unlink = async () => {
    setBusy("unlink");
    const { error } = await supabase.from("cards").update({ linked_template_id: null }).eq("id", card.id);
    setBusy(null);
    if (error) return toast.error("Couldn't unlink this card");
    toast.success("Card unlinked. Its current design stays as it is.");
    onChanged();
  };

  const push = async () => {
    setBusy("push");
    const { data: links } = await supabase.from("card_links").select("*").eq("card_id", card.id);
    const snapshot = buildCardSnapshot(card as any, (links ?? []) as any);
    const { error } = await supabase.from("card_templates").update({ layout_data: snapshot as any }).eq("id", templateId);
    setBusy(null);
    if (error) return toast.error("Couldn't update the template");
    toast.success(isPermanentSuperAdmin
      ? `Template updated. ${linkedCount} linked card${linkedCount === 1 ? "" : "s"} now use this design.`
      : "Template updated. Your other cards were not changed.");
    onChanged();
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-card p-4 sm:flex-row sm:items-center">
      <Link2 className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">Linked to "{template.name}"</p>
        <p className="text-sm text-muted-foreground">
          {canPush && !isPermanentSuperAdmin
            ? "Updating this template saves the design only; your other cards are not changed"
            : "This card's look updates automatically when the template changes"} · {linkedCount} linked card{linkedCount === 1 ? "" : "s"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canPush && (
          <Button className="min-h-[44px] gap-2" onClick={push} disabled={!!busy}>
            {busy === "push" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            Update template from this card
          </Button>
        )}
        <Button variant="outline" className="min-h-[44px] gap-2" onClick={unlink} disabled={!!busy}>
          {busy === "unlink" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2Off className="h-4 w-4" />}
          Unlink
        </Button>
      </div>
    </div>
  );
}
