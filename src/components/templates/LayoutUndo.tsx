import { useEffect, useState } from "react";
import { Loader2, Redo2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getLayoutBackup, undoCardLayout, type LayoutBackup } from "@/lib/layoutBackup";

import type { Tables } from "@/integrations/supabase/types";

interface Props {
  cardId: string;
  revision?: unknown;
  onUndone: (restored?: Tables<"cards">) => void;
}

/** One-tap undo (and redo) of the last layout applied to this card. */
export function LayoutUndo({ cardId, revision, onUndone }: Props) {
  const [backup, setBackup] = useState<LayoutBackup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getLayoutBackup(cardId).then(b => { if (active) setBackup(b); }).catch(() => { if (active) setBackup(null); });
    return () => { active = false; };
  }, [cardId, revision]);

  if (!backup) return null;
  const when = new Date(backup.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const Icon = backup.isRedo ? Redo2 : Undo2;

  const run = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const restored = await undoCardLayout(cardId);
      setBackup(await getLayoutBackup(cardId).catch(() => null));
      toast.success(backup.isRedo ? "Layout put back on your card." : "Layout change undone. Your card is back to its earlier design.");
      onUndone(restored);
    } catch (cause) {
      console.error("[LayoutUndo] failed:", cause);
      setError("Couldn't undo right now. Nothing was changed; please try again.");
    } finally { setBusy(false); }
  };

  return (
    <section aria-label="Undo layout change" className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
      <p className="text-sm text-foreground/90">
        {backup.isRedo
          ? "You undid a layout change. You can put that layout back on this card."
          : <>Changed your mind? Bring back the design this card had before {backup.layoutName ? <b>“{backup.layoutName}”</b> : "the last layout"} was applied ({when}).</>}
        {" "}Only this card changes.
      </p>
      <Button type="button" variant="outline" className="min-h-11 w-full gap-2 sm:w-auto" onClick={run} disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
        {busy ? "Working…" : backup.isRedo ? "Redo layout change" : "Undo last layout change"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
