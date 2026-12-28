import { useRef, useState } from "react";
import { toast } from "sonner";
import CardEditor from "@/pages/CardEditor";
import RequireAuth from "@/components/auth/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { saveCardBranding, type CardBrandingScope } from "@/lib/cardBranding";
import { CARD_EDIT_TITLES, type CardEditSection } from "@/lib/cardEditSections";
import type { Tables } from "@/integrations/supabase/types";

interface Props {
  card: Pick<Tables<"cards">, "id" | "user_id" | "full_name">;
  section: CardEditSection;
  onSaved: () => void;
  onClose: () => void;
}

/** The window that edits one part of the Actual Card. */
export default function LiveCardSectionEditor({ card, section, onSaved, onClose }: Props) {
  const { user, isPermanentSuperAdmin } = useAuth();
  const closeRef = useRef<(() => void) | null>(null);
  const [scope, setScope] = useState<CardBrandingScope>("card");
  const [confirm, setConfirm] = useState<((yes: boolean) => void) | null>(null);

  const answer = (yes: boolean) => {
    confirm?.(yes);
    setConfirm(null);
  };

  // Title, company and bio can also be copied to other cards.
  const shareBranding = async (saved: Tables<"cards">) => {
    if (section !== "basics" || scope === "card" || !user) return true;
    if (scope === "all") {
      const yes = await new Promise<boolean>((resolve) => setConfirm(() => resolve));
      if (!yes) return false;
    }
    await saveCardBranding(
      saved.id,
      saved.user_id,
      user.id,
      { title: saved.title ?? "", subtitle: saved.company ?? "", description: saved.bio ?? "" },
      scope,
      isPermanentSuperAdmin,
    );
    onSaved();
    toast.success(scope === "owned" ? "Title, company and bio are updated on all your cards." : "Title, company and bio are updated on every member's card.");
    return true;
  };

  // Members change only this card; reaching other cards is for the admin account.
  const scopeChoice = section === "basics" && isPermanentSuperAdmin && (
    <fieldset className="space-y-3">
      <legend className="pb-2 text-sm font-medium">Where should title, company and bio apply?</legend>
      <RadioGroup value={scope} onValueChange={(value) => setScope(value as CardBrandingScope)} className="gap-3">
        <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-primary/25 px-3"><RadioGroupItem value="card" />Apply to this card only</Label>
        <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-primary/25 px-3"><RadioGroupItem value="owned" />Apply to all my cards</Label>
        <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-primary/25 px-3"><RadioGroupItem value="all" />Apply to every member's card</Label>
      </RadioGroup>
    </fieldset>
  );

  const doneLabel = section !== "basics" || scope === "card" ? "Done" : scope === "owned" ? "Save to all my cards" : "Save to every member's card";

  return (
    <>
      <Sheet open onOpenChange={(open) => { if (!open) (closeRef.current ?? onClose)(); }}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[92dvh] max-w-2xl overflow-x-hidden rounded-t-3xl border-primary/40 px-4 pb-0 pt-5"
          // A stray tap outside must not close the window mid-edit.
          onInteractOutside={(event) => event.preventDefault()}
        >
          <SheetHeader className="mb-4 pr-12 text-left">
            <SheetTitle className="text-primary">{CARD_EDIT_TITLES[section]}</SheetTitle>
            <SheetDescription>{card.full_name}</SheetDescription>
          </SheetHeader>
          <RequireAuth>
            <CardEditor focus={{ cardId: card.id, section, onSaved, onClose, closeRef, extra: scopeChoice, beforeClose: shareBranding, doneLabel }} />
          </RequireAuth>
        </SheetContent>
      </Sheet>
      <AlertDialog open={!!confirm} onOpenChange={(open) => { if (!open) answer(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change every member's card?</AlertDialogTitle>
            <AlertDialogDescription>This replaces the title, company and bio on every card in Card-Ex. Names, contacts, designs and payment details stay unchanged.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => answer(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => answer(true)}>Yes, update every card</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
