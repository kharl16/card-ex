import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Pencil, Save, LayoutTemplate } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { canEditCardBranding, saveCardBranding } from "@/lib/cardBranding";
import type { Tables } from "@/integrations/supabase/types";

interface Props {
  card: Tables<"cards">;
  onSaved: (card: Tables<"cards">) => void;
}

export default function PublicCardBrandingPanel({ card, onSaved }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branding, setBranding] = useState({ title: "", subtitle: "", description: "" });
  if (!canEditCardBranding(card.user_id, user?.id)) return null;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || busy) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await saveCardBranding(card.id, card.user_id, user.id, branding);
      onSaved(saved);
      setOpen(false);
      toast.success("Your public card branding is updated.");
    } catch {
      setError("Couldn't save your branding. Your changes are still here; please try again.");
    } finally { setBusy(false); }
  };

  return <>
    <section aria-label="Card owner controls" className="flex flex-wrap items-center gap-2 border-b border-primary/30 bg-background/80 px-4 py-3">
      <span className="mr-auto text-sm font-semibold text-primary">Your card</span>
      <Button variant="outline" className="min-h-11 gap-2" onClick={() => {
        setBranding({ title: card.title ?? "", subtitle: card.company ?? "", description: card.bio ?? "" });
        setError(null);
        setOpen(true);
      }}><Pencil className="h-4 w-4" />Edit branding</Button>
      <Button asChild variant="outline" className="min-h-11 gap-2"><Link to="/dashboard/layout-templates"><LayoutTemplate className="h-4 w-4" />Layouts</Link></Button>
    </section>
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-primary/50 sm:max-w-lg">
        <DialogHeader><DialogTitle>Edit public-card branding</DialogTitle><DialogDescription>{card.full_name}</DialogDescription></DialogHeader>
        <form onSubmit={save} className="space-y-5">
          <div className="space-y-2"><Label htmlFor="branding-title">Title</Label><Input id="branding-title" value={branding.title} onChange={e => setBranding({ ...branding, title: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="branding-subtitle">Subtitle / company</Label><Input id="branding-subtitle" value={branding.subtitle} onChange={e => setBranding({ ...branding, subtitle: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="branding-description">Description / bio</Label><Textarea id="branding-description" rows={5} value={branding.description} onChange={e => setBranding({ ...branding, description: e.target.value })} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy} className="min-h-11 gap-2">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save branding</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}