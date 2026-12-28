import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp, Pencil, LayoutTemplate, Palette } from "lucide-react";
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

const clampOffset = (offset: number, height: number) => Math.max(-height, Math.min(0, offset));
const arrowClassName = "pointer-events-auto h-11 w-14 touch-none select-none rounded-b-2xl rounded-t-none border-primary/80 bg-background p-0 text-foreground shadow-lg hover:bg-background hover:text-foreground active:bg-background active:text-foreground focus:bg-background focus:text-foreground [&_svg]:size-6";

export function shouldOpenCardOptions(offset: number, height: number, velocity: number) {
  if (velocity > 0.45) return true;
  if (velocity < -0.45) return false;
  return height + offset >= height * 0.4;
}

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
  const mountedPanels = useRef(new WeakSet<HTMLDivElement>());
  const arrowRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const panelObserver = useRef<ResizeObserver | null>(null);
  const height = useRef(400);
  const offset = useMotionValue(-400);
  const reducedMotion = useReducedMotion();
  const [overlayOpacity, setOverlayOpacity] = useState(0);
  const suppressClick = useRef(false);
  const animation = useRef<{ stop: () => void } | null>(null);
  const gesture = useRef<{
    pointerId: number; x: number; y: number; delta: number; lastY: number;
    lastTime: number; velocity: number; opening: boolean; dragged: boolean; base: number;
  } | null>(null);
  useMotionValueEvent(offset, "change", value => {
    if (panelRef.current) panelRef.current.style.transform = `translateY(${value}px)`;
    setOverlayOpacity(Math.max(0, Math.min(1, 1 + value / height.current)));
  });
  useEffect(() => () => { animation.current?.stop(); panelObserver.current?.disconnect(); }, []);

  const settle = useCallback((open: boolean) => {
    animation.current?.stop();
    if (reducedMotion) {
      offset.set(open ? 0 : -height.current);
      if (!open) setOptionsOpen(false);
      return;
    }
    animation.current = animate(offset, open ? 0 : -height.current, {
      duration: 0.26,
      ease: [0.22, 1, 0.36, 1],
      onComplete: () => { if (!open) setOptionsOpen(false); },
    });
  }, [offset, reducedMotion]);

  const mountPanel = useCallback((panel: HTMLDivElement | null) => {
    panelRef.current = panel;
    if (!panel || mountedPanels.current.has(panel)) return;
    mountedPanels.current.add(panel);
    panelObserver.current?.disconnect();
    const measure = () => {
      height.current = panel.getBoundingClientRect().height || 400;
      const current = gesture.current;
      if (current?.opening) {
        current.base = -height.current;
        offset.set(clampOffset(current.base + current.delta, height.current));
      }
    };
    measure();
    if (!gesture.current) {
      offset.set(-height.current);
      panel.style.transform = `translateY(${-height.current}px)`;
      settle(true);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    panelObserver.current = observer;
  }, [offset, settle]);

  const startDrag = (event: PointerEvent<HTMLElement>, opening: boolean, handle = false) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (!opening && !handle && (!(event.target as HTMLElement).closest("[data-card-options-drag]") || (event.target as HTMLElement).closest("a, button, input, [role=button]"))) return;
    animation.current?.stop();
    suppressClick.current = false;
    gesture.current = {
      pointerId: event.pointerId, x: event.clientX, y: event.clientY, delta: 0,
      lastY: event.clientY, lastTime: event.timeStamp, velocity: 0,
      opening, dragged: false, base: opening ? -height.current : offset.get(),
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const delta = event.clientY - current.y;
    if (!current.dragged) {
      if (Math.abs(delta) < 6 || Math.abs(delta) <= Math.abs(event.clientX - current.x)) return;
      if (current.opening && delta < 0) return;
      current.dragged = true;
      suppressClick.current = true;
      if (current.opening) setOptionsOpen(true);
    }
    event.preventDefault();
    const elapsed = event.timeStamp - current.lastTime;
    if (elapsed > 0) current.velocity = (event.clientY - current.lastY) / elapsed;
    current.lastY = event.clientY;
    current.lastTime = event.timeStamp;
    current.delta = delta;
    offset.set(clampOffset(current.base + delta, height.current));
  };
  const endDrag = (event: PointerEvent<HTMLElement>, cancelled = false) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!current.dragged) return;
    const velocity = event.timeStamp - current.lastTime <= 100 && Math.abs(current.delta) >= 12 ? current.velocity : 0;
    settle(cancelled ? !current.opening : shouldOpenCardOptions(offset.get(), height.current, velocity));
  };
  const [layoutsOpen, setLayoutsOpen] = useState(false);
  const canEdit = canEditCardBranding(card.user_id, user?.id, isSuperAdmin);

  return <>
    <section aria-label="Card controls" className="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-40 mx-auto flex max-w-2xl justify-center">
      <Button
        ref={arrowRef}
        variant="outline"
        aria-label="Card options"
        aria-expanded={optionsOpen}
        aria-haspopup="dialog"
        aria-controls="card-options-panel"
        data-floating-control
        className={arrowClassName}
        onKeyDown={event => { if (event.key === "Escape" && optionsOpen) { event.preventDefault(); settle(false); } }}
        onPointerDown={event => startDrag(event, true)}
        onPointerMove={moveDrag}
        onPointerUp={event => endDrag(event)}
        onPointerCancel={event => endDrag(event, true)}
        onLostPointerCapture={event => endDrag(event, true)}
        onClick={() => { if (!suppressClick.current) setOptionsOpen(true); suppressClick.current = false; }}
      >
        <ChevronDown className="h-6 w-6" strokeWidth={3} aria-hidden />
      </Button>
    </section>
    <Sheet open={optionsOpen} onOpenChange={open => open ? setOptionsOpen(true) : settle(false)}>
      <SheetContent
        ref={mountPanel}
        style={{ transform: "translateY(-100%)", animation: "none", transition: "none", willChange: "transform" }}
        overlayProps={{
          style: { opacity: overlayOpacity, animation: "none", transition: "none" },
          onPointerDown: event => { if (event.target === event.currentTarget) settle(false); },
        }}
        onKeyDownCapture={event => { if (event.key === "Escape") { event.preventDefault(); settle(false); } }}
        onEscapeKeyDown={event => { event.preventDefault(); settle(false); }}
        onCloseAutoFocus={event => { event.preventDefault(); arrowRef.current?.focus(); }}
        onOpenAutoFocus={event => { if (gesture.current) event.preventDefault(); }}
        id="card-options-panel"
        side="top"
        className="mx-auto max-h-[85dvh] max-w-2xl overflow-y-auto rounded-b-3xl border-primary/40 bg-background/95 px-5 pb-2 pt-[calc(1.5rem+env(safe-area-inset-top))] backdrop-blur-xl motion-reduce:animate-none motion-reduce:transition-none [&>button:last-child]:right-[max(0.75rem,env(safe-area-inset-right))] [&>button:last-child]:top-[calc(0.75rem+env(safe-area-inset-top))]"
        onPointerDown={event => startDrag(event, false)}
        onPointerMove={moveDrag}
        onPointerUp={event => endDrag(event)}
        onPointerCancel={event => endDrag(event, true)}
        onLostPointerCapture={event => endDrag(event, true)}
      >
        <Button
          variant="outline"
          aria-label="Close card options"
          aria-expanded="true"
          className={`${arrowClassName} absolute left-1/2 top-0 -translate-x-1/2`}
          onPointerDown={event => { event.stopPropagation(); startDrag(event, false, true); }}
          onPointerMove={event => { event.stopPropagation(); moveDrag(event); }}
          onPointerUp={event => { event.stopPropagation(); endDrag(event); }}
          onPointerCancel={event => { event.stopPropagation(); endDrag(event, true); }}
          onLostPointerCapture={event => { event.stopPropagation(); endDrag(event, true); }}
          onClick={() => { if (!suppressClick.current) settle(false); suppressClick.current = false; }}
        ><ChevronUp className="h-6 w-6" strokeWidth={3} aria-hidden /></Button>
        <SheetHeader data-card-options-drag className="touch-none select-none pr-12 pt-6 text-left">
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
          onPointerDown={event => { event.stopPropagation(); startDrag(event, false, true); }}
          onPointerMove={event => { event.stopPropagation(); moveDrag(event); }}
          onPointerUp={event => { event.stopPropagation(); endDrag(event); }}
          onPointerCancel={event => { event.stopPropagation(); endDrag(event, true); }}
          onLostPointerCapture={event => { event.stopPropagation(); endDrag(event, true); }}
          onClick={() => { if (!suppressClick.current) settle(false); suppressClick.current = false; }}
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
