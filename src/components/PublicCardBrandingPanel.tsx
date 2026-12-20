import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Loader2, Pencil, Save, LayoutTemplate, Palette } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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

import AddToHomeScreenButton from "@/components/AddToHomeScreenButton";
import FloatingTagexButton from "@/components/FloatingTagexButton";

interface Props {
  card: Tables<"cards">;
  onSaved: (card: Tables<"cards">) => void;
  referralCode?: string | null;
}

export default function PublicCardBrandingPanel({ card, onSaved, referralCode }: Props) {
  const { user, isSuperAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const gestureStart = useRef<{ x: number; y: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [layoutsOpen, setLayoutsOpen] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<CardBrandingScope>("card");
  const [branding, setBranding] = useState({ title: "", subtitle: "", description: "" });
  const canEdit = canEditCardBranding(card.user_id, user?.id, isSuperAdmin);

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
    <section aria-label="Card controls" className="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-40 mx-auto flex max-w-2xl justify-center">
      <Button
        variant="outline"
        aria-label="Card options"
        aria-expanded={optionsOpen}
        aria-haspopup="dialog"
        aria-controls="card-options-panel"
        className="pointer-events-auto h-11 w-14 touch-none select-none rounded-b-2xl rounded-t-none border-primary/40 bg-background/95 p-0 text-primary shadow-lg backdrop-blur-xl"
        onPointerDown={event => {
          gestureStart.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerUp={event => {
          const start = gestureStart.current;
          gestureStart.current = null;
          if (start && event.clientY - start.y >= 24 && Math.abs(event.clientY - start.y) > Math.abs(event.clientX - start.x)) setOptionsOpen(true);
        }}
        onPointerCancel={() => { gestureStart.current = null; }}
        onClick={() => setOptionsOpen(true)}
      >
        <ChevronDown className="h-6 w-6" aria-hidden />
      </Button>
    </section>
    <Sheet open={optionsOpen} onOpenChange={setOptionsOpen}>
      <SheetContent
        id="card-options-panel"
        side="top"
        className="mx-auto max-h-[85dvh] max-w-2xl overflow-y-auto rounded-b-3xl border-primary/40 bg-background/95 px-5 pb-2 pt-[calc(1.5rem+env(safe-area-inset-top))] backdrop-blur-xl motion-reduce:animate-none motion-reduce:transition-none [&>button:last-child]:right-[max(0.75rem,env(safe-area-inset-right))] [&>button:last-child]:top-[calc(0.75rem+env(safe-area-inset-top))]"
        onTouchStart={event => {
          const touch = event.touches[0];
          touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchEnd={event => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (start && touch && start.y - touch.clientY >= 32 && start.y - touch.clientY > Math.abs(start.x - touch.clientX)) setOptionsOpen(false);
        }}
        onTouchCancel={() => { touchStart.current = null; }}
      >
        <SheetHeader className="pr-12 text-left">
          <SheetTitle className="text-primary">{canEdit ? (card.user_id === user?.id ? "Your card" : "Super admin editing") : "Card options"}</SheetTitle>
          <SheetDescription>Choose an action. Swipe up or tap outside to tuck away.</SheetDescription>
        </SheetHeader>
        <div className="mt-4 grid gap-2">
          <FloatingTagexButton variant="panel" referralCode={referralCode} cardId={card.id} />
          <AddToHomeScreenButton label="Install Card-Ex" variant="outline" />
          {canEdit && <>
          {card.user_id === user?.id && <Button variant="outline" className="min-h-11 justify-start gap-3 rounded-xl border-primary/30" onClick={() => { setOptionsOpen(false); setThemeOpen(true); }}><Palette className="h-4 w-4" aria-hidden />Change theme</Button>}
          <Button variant="outline" className="min-h-11 justify-start gap-3 rounded-xl border-primary/30" onClick={() => {
            setOptionsOpen(false);
            setBranding({ title: card.title ?? "", subtitle: card.company ?? "", description: card.bio ?? "" });
            setScope("card");
            setError(null);
            setOpen(true);
          }}><Pencil className="h-4 w-4" aria-hidden />Edit branding</Button>
          {card.user_id === user?.id ? <Button variant="outline" className="min-h-11 justify-start gap-3 rounded-xl border-primary/30" onClick={() => { setOptionsOpen(false); setLayoutsOpen(true); }}><LayoutTemplate className="h-4 w-4" aria-hidden />Layouts</Button> : <Button asChild variant="outline" className="min-h-11 justify-start gap-3 rounded-xl border-primary/30"><Link to="/dashboard/layout-templates" onClick={() => setOptionsOpen(false)}><LayoutTemplate className="h-4 w-4" aria-hidden />Layouts</Link></Button>}
          </>}
        </div>
        <Button
          variant="ghost"
          aria-label="Swipe up to close card options"
          className="mt-1 min-h-11 w-full touch-none select-none"
          onPointerDown={event => {
            gestureStart.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture?.(event.pointerId);
          }}
          onPointerUp={event => {
            const start = gestureStart.current;
            gestureStart.current = null;
            if (start && start.y - event.clientY >= 24 && start.y - event.clientY > Math.abs(start.x - event.clientX)) setOptionsOpen(false);
          }}
          onPointerCancel={() => { gestureStart.current = null; }}
          onClick={() => setOptionsOpen(false)}
        ><span aria-hidden className="h-1 w-12 rounded-full bg-primary/60" /></Button>
      </SheetContent>
    </Sheet>
    {card.user_id === user?.id && <PublicCardThemePicker card={card} onSaved={onSaved} hideTrigger open={themeOpen} onOpenChange={setThemeOpen} />}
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
