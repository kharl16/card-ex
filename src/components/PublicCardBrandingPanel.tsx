import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Loader2, Pencil, Save, LayoutTemplate, Palette, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { canEditCardBranding, saveCardBranding, type CardBrandingScope } from "@/lib/cardBranding";
import type { Tables } from "@/integrations/supabase/types";
import PublicCardThemePicker from "@/components/ambient/PublicCardThemePicker";
import { ChangeTemplateDialog } from "@/components/templates/ChangeTemplateDialog";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  card: Tables<"cards">;
  onSaved: (card: Tables<"cards">) => void;
}

export default function PublicCardBrandingPanel({ card, onSaved }: Props) {
  const { user, isSuperAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [layoutsOpen, setLayoutsOpen] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<CardBrandingScope>("card");
  const [branding, setBranding] = useState({ title: "", subtitle: "", description: "" });
  if (!canEditCardBranding(card.user_id, user?.id, isSuperAdmin)) return null;

  const performSave = async () => {
    if (!user || busy) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await saveCardBranding(card.id, card.user_id, user.id, branding, scope, isSuperAdmin);
      onSaved(saved);
      setConfirmAll(false);
      setOpen(false);
      toast.success(scope === "card" ? "This card's branding is updated." : scope === "owned" ? "Branding is updated on all your cards." : "Branding is updated on every member's card.");
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : "Please try again.";
      setError(`Couldn't save your branding. Your changes are still here. ${detail}`);
    } finally { setBusy(false); }
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (scope === "all") setConfirmAll(true);
    else void performSave();
  };

  return <>
    <section aria-label="Card owner controls" className="space-y-3 border-b border-primary/30 bg-background/80 px-4 pb-4 pt-[calc(5rem+env(safe-area-inset-top))]">
      <span className="block text-sm font-semibold tracking-wide text-primary">{card.user_id === user?.id ? "Your card" : "Super admin editing"}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="group h-11 w-full justify-between rounded-xl border-primary/40 bg-primary/5 px-4 text-sm">
            <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" aria-hidden />Card options</span>
            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" sideOffset={8} className="w-[calc(100vw-2rem)] max-w-sm rounded-xl border-primary/40 p-2">
          {card.user_id === user?.id && <DropdownMenuItem className="min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-sm" onSelect={() => setThemeOpen(true)}><Palette className="h-4 w-4" aria-hidden />Change theme</DropdownMenuItem>}
          <DropdownMenuItem className="min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-sm" onSelect={() => {
            setBranding({ title: card.title ?? "", subtitle: card.company ?? "", description: card.bio ?? "" });
            setScope("card");
            setError(null);
            setOpen(true);
          }}><Pencil className="h-4 w-4" aria-hidden />Edit branding</DropdownMenuItem>
          {card.user_id === user?.id ? <DropdownMenuItem className="min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-sm" onSelect={() => setLayoutsOpen(true)}><LayoutTemplate className="h-4 w-4" aria-hidden />Layouts</DropdownMenuItem> : <DropdownMenuItem asChild className="min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-sm"><Link to="/dashboard/layout-templates"><LayoutTemplate className="h-4 w-4" aria-hidden />Layouts</Link></DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      {card.user_id === user?.id && <PublicCardThemePicker card={card} onSaved={onSaved} hideTrigger open={themeOpen} onOpenChange={setThemeOpen} />}
    </section>
    {layoutsOpen && <ChangeTemplateDialog card={card} open={layoutsOpen} onOpenChange={setLayoutsOpen} onApplied={() => {
      void (async () => {
        const { data, error } = await supabase.from("cards").select("*").eq("id", card.id).single();
        if (data && !error) onSaved(data);
        else toast.error("Layout saved. Refresh your card to see it.");
      })();
    }} />}
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-primary/50 sm:max-w-lg">
        <DialogHeader><DialogTitle>Edit public-card branding</DialogTitle><DialogDescription>{card.full_name}</DialogDescription></DialogHeader>
        <form onSubmit={save} className="space-y-5">
          <div className="space-y-2"><Label htmlFor="branding-title">Title</Label><Input id="branding-title" maxLength={100} value={branding.title} onChange={e => setBranding({ ...branding, title: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="branding-subtitle">Subtitle / company</Label><Input id="branding-subtitle" maxLength={100} value={branding.subtitle} onChange={e => setBranding({ ...branding, subtitle: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="branding-description">Description / bio</Label><Textarea id="branding-description" maxLength={1000} rows={5} value={branding.description} onChange={e => setBranding({ ...branding, description: e.target.value })} /></div>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Where should this branding apply?</legend>
            <RadioGroup value={scope} onValueChange={value => setScope(value as CardBrandingScope)} className="gap-3">
              <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-primary/25 px-3"><RadioGroupItem value="card" id="branding-scope-card" />Apply to this card only</Label>
              <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-primary/25 px-3"><RadioGroupItem value="owned" id="branding-scope-owned" />Apply to all my cards</Label>
              {isSuperAdmin && <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-primary/25 px-3"><RadioGroupItem value="all" id="branding-scope-all" />Apply to every member's card</Label>}
            </RadioGroup>
          </fieldset>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy} className="min-h-11 gap-2">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save branding</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <AlertDialog open={confirmAll} onOpenChange={value => { if (!busy) setConfirmAll(value); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Change every member's card?</AlertDialogTitle><AlertDialogDescription>This replaces the title, subtitle and description on every card in Card-Ex. Names, contacts, designs and payment details stay unchanged.</AlertDialogDescription></AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={event => { event.preventDefault(); void performSave(); }}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Yes, update every card"}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
