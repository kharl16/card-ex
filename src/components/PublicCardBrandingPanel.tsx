import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Pencil, LayoutTemplate, Palette } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { canEditCardBranding } from "@/lib/cardBranding";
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
  /** Starts editing right on the Actual Card. */
  onEditCard: () => void;
}

export default function PublicCardBrandingPanel({ card, onSaved, referralCode, onEditCard }: Props) {
  const { user, isSuperAdmin } = useAuth();
  const [themeOpen, setThemeOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const gestureStart = useRef<{ x: number; y: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [layoutsOpen, setLayoutsOpen] = useState(false);
  const canEdit = canEditCardBranding(card.user_id, user?.id, isSuperAdmin);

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
          <Button variant="outline" className="min-h-11 justify-start gap-3 rounded-xl border-primary/30" onClick={() => { setOptionsOpen(false); onEditCard(); }}><Pencil className="h-4 w-4" aria-hidden />Edit Card</Button>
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
  </>;
}
