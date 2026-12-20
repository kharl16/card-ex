import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Palette } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AMBIENT_THEMES, getCardAmbientTheme, type AmbientThemeId } from "@/lib/ambientThemes";
import { getActiveTheme, type CardTheme } from "@/lib/theme";
import { saveCardAmbientTheme } from "@/lib/saveCardAmbientTheme";
import { saveCardWindowTint, WINDOW_TINTS } from "@/lib/cardWindowTint";
import type { Tables } from "@/integrations/supabase/types";
import AmbientThemeBackground from "./AmbientThemeBackground";
import { cn } from "@/lib/utils";

interface Props {
  card: Tables<"cards">;
  onSaved: (card: Tables<"cards">) => void;
  /** The Actual Card's pull-down can open this dialog without a second visible button. */
  hideTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function PublicCardThemePicker({ card, onSaved, hideTrigger = false, open: controlledOpen, onOpenChange }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (value: boolean) => {
    onOpenChange?.(value);
    if (controlledOpen === undefined) setUncontrolledOpen(value);
  };
  const [pendingChoice, setPendingChoice] = useState<AmbientThemeId | null>(null);
  const [customTint, setCustomTint] = useState("#010309");
  const saving = useRef(false);
  const selected = getCardAmbientTheme(getActiveTheme(card.theme as unknown as CardTheme));
  const mutation = useMutation({
    mutationFn: (choice: AmbientThemeId) => saveCardAmbientTheme(card.id, card.user_id, user?.id || "", choice),
    onSuccess: saved => {
      onSaved(saved);
      void queryClient.invalidateQueries();
      toast.success("Theme saved. Your photos are unchanged.");
    },
    onSettled: () => { saving.current = false; setPendingChoice(null); },
  });
  const resetMutation = mutation.reset;
  const tintMutation = useMutation({
    mutationFn: (color: string) => saveCardWindowTint(card.id, card.user_id, user?.id || "", color),
    onSuccess: saved => {
      onSaved(saved);
      void queryClient.invalidateQueries();
      toast.success("Tint saved. Your photos and ambience are unchanged.");
    },
    onSettled: () => { saving.current = false; },
  });
  const saveTint = (color: string) => {
    if (saving.current) return;
    saving.current = true;
    tintMutation.mutate(color);
  };
  useEffect(() => {
    if (open) resetMutation();
  }, [open, resetMutation]);
  if (!user || user.id !== card.user_id) return null;

  return <>
    {!hideTrigger && <Button variant="outline" className="h-auto min-h-[72px] min-w-0 flex-col gap-1.5 whitespace-normal rounded-xl border-primary/40 bg-primary/5 px-1 py-3 text-xs sm:min-h-11 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm" onClick={() => setOpen(true)}>
      <Palette className="h-4 w-4" aria-hidden />Change theme
    </Button>}
    <Dialog open={open} onOpenChange={value => { if (!saving.current) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-primary/50 sm:max-w-xl">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle>Change card theme</DialogTitle>
          <DialogDescription>Tap a theme to save it instantly. Your cover, profile, logo and gallery photos stay unchanged.</DialogDescription>
        </DialogHeader>
        {card.linked_template_id && <p className="text-sm text-muted-foreground">This card follows a linked layout. Future layout updates may replace this theme.</p>}
        <section aria-label="Tile & Background Tint" className="rounded-2xl border border-primary/30 p-4">
          <h3 className="text-base font-semibold">Tile &amp; Background Tint</h3>
          <p className="mt-1 text-sm text-muted-foreground">Change the glass windows and base color without changing your photos or ambience.</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {WINDOW_TINTS.map(option => <Button key={option.color} variant="outline" className="min-h-11 whitespace-normal" disabled={mutation.isPending || tintMutation.isPending}
              aria-pressed={getActiveTheme(card.theme as unknown as CardTheme).windowTint === option.color} onClick={() => saveTint(option.color)}>
              <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border border-primary/40" style={{ backgroundColor: option.color }} />{option.name}
            </Button>)}
            <Button variant="outline" className="min-h-11 whitespace-normal" disabled={mutation.isPending || tintMutation.isPending} onClick={() => saveTint("original")}>Original Template Tint</Button>
            <Button variant="outline" className="min-h-11 whitespace-normal" disabled={mutation.isPending || tintMutation.isPending} onClick={() => saveTint("#010309")}>Reset to Classic Black</Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 items-center gap-2 text-sm">Custom color
              <input type="color" aria-label="Custom tint color" className="h-11 w-14 cursor-pointer rounded border border-primary/40 bg-transparent" value={customTint} onChange={event => setCustomTint(event.target.value)} disabled={mutation.isPending || tintMutation.isPending} />
            </label>
            <Button variant="outline" className="min-h-11" disabled={mutation.isPending || tintMutation.isPending} onClick={() => saveTint(customTint)}>Apply custom tint</Button>
          </div>
          {tintMutation.isPending && <p role="status" className="mt-2 text-sm">Saving your tint…</p>}
          {tintMutation.isError && <p role="alert" className="mt-2 text-sm text-destructive">Couldn't save your tint. Your photos are unchanged. Please try again.</p>}
        </section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {AMBIENT_THEMES.map(option => <button key={option.id} type="button" aria-label={option.name}
            aria-pressed={selected === option.id} disabled={mutation.isPending || tintMutation.isPending}
            onClick={() => {
              if (saving.current || selected === option.id) return;
              saving.current = true;
              setPendingChoice(option.id);
              mutation.mutate(option.id);
            }}
            className={cn("overflow-hidden rounded-2xl border bg-card/50 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-wait", selected === option.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/50")}>
            <div className="ambient-theme-choice-art [--ambient-choice-art-height:96px]" data-ambient-theme={option.id}>
              <AmbientThemeBackground theme={option.id} contained staticPreview />
              {selected === option.id && <span className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-6 w-6" aria-hidden /></span>}
            </div>
            <span className="block p-4">
              <span className="block text-base font-semibold">{option.name}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{option.description}</span>
              {selected === option.id && <span className="mt-2 block text-sm font-bold text-primary">In use</span>}
              {pendingChoice === option.id && <span className="mt-2 flex items-center gap-2 text-sm text-primary"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Saving…</span>}
            </span>
          </button>)}
        </div>
        {mutation.isPending && <p role="status" className="text-sm text-primary">Saving your theme…</p>}
        {mutation.isError && <p role="alert" className="text-sm text-destructive">Couldn't save your theme. Your current theme and photos are unchanged. Tap the theme again to retry.</p>}
      </DialogContent>
    </Dialog>
  </>;
}