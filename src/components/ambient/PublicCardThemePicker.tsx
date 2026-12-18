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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {AMBIENT_THEMES.map(option => <button key={option.id} type="button" aria-label={option.name}
            aria-pressed={selected === option.id} disabled={mutation.isPending}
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