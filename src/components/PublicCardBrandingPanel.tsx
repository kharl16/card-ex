import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useMotionValue, useMotionValueEvent, useReducedMotion } from "framer-motion";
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

const clampOffset = (offset: number, height: number) => Math.max(-height, Math.min(0, offset));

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
    const panel = panelRef.current;
    if (panel) panel.style.transition = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      offset.set(open ? 0 : -height.current);
      if (panel) panel.style.transform = `translateY(${open ? 0 : -height.current}px)`;
      setOverlayOpacity(open ? 1 : 0);
      timer = setTimeout(() => {
        if (panel) panel.style.transition = "none";
        if (!open) setOptionsOpen(false);
      }, 260);
    });
    animation.current = { stop: () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (panel) panel.style.transition = "none";
    } };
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

  const startDrag = (event: PointerEvent<HTMLElement>, opening: boolean) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (!opening && (event.target as HTMLElement).closest("a, button, input, [role=button]")) return;
    const displayed = panelRef.current ? new DOMMatrixReadOnly(getComputedStyle(panelRef.current).transform).m42 : offset.get();
    animation.current?.stop();
    if (!opening) offset.set(displayed);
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
        className="pointer-events-auto h-11 w-14 touch-none select-none rounded-b-2xl rounded-t-none border-primary/60 bg-background p-0 text-primary shadow-lg backdrop-blur-xl hover:bg-background hover:text-primary active:bg-background active:text-primary focus:bg-background focus:text-primary"
        onKeyDown={event => { if (event.key === "Escape" && optionsOpen) { event.preventDefault(); settle(false); } }}
        onPointerDown={event => startDrag(event, true)}
        onPointerMove={moveDrag}
        onPointerUp={event => endDrag(event)}
        onPointerCancel={event => endDrag(event, true)}
        onClick={() => { if (!suppressClick.current) setOptionsOpen(true); suppressClick.current = false; }}
      >
        <ChevronDown className="h-6 w-6" aria-hidden />
      </Button>
    </section>
    <Sheet open={optionsOpen} onOpenChange={open => open ? setOptionsOpen(true) : settle(false)}>
      <SheetContent
        ref={mountPanel}
        style={{ transform: "translateY(-100%)", animation: "none", transition: "none", willChange: "transform" }}
        overlayProps={{
          style: { opacity: overlayOpacity, animation: "none", transition: reducedMotion ? "none" : "opacity 260ms ease", transitionDuration: gesture.current ? "0ms" : undefined },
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
      >
        <SheetHeader className="touch-none pr-12 text-left">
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
          onPointerDown={event => { event.stopPropagation(); startDrag(event, true); if (gesture.current) { gesture.current.opening = false; gesture.current.base = offset.get(); } }}
          onPointerMove={event => { event.stopPropagation(); moveDrag(event); }}
          onPointerUp={event => { event.stopPropagation(); endDrag(event); }}
          onPointerCancel={event => { event.stopPropagation(); endDrag(event, true); }}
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
