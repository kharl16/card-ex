import atelierBg from "@/assets/layout-templates/atelier-bg.webp";
import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, LayoutTemplate, Link2, Loader2, Pencil, Plus, RefreshCw, UploadCloud, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, PERMANENT_SUPER_ADMIN_EMAIL } from "@/contexts/AuthContext";
import { useTemplates, type CardTemplate } from "@/hooks/useTemplates";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import PageBackButton from "@/components/PageBackButton";
import { SaveTemplateDialog } from "@/components/templates/SaveTemplateDialog";
import { TemplatePreviewDialog } from "@/components/templates/TemplatePreviewDialog";
import { EditTemplateDialog } from "@/components/templates/EditTemplateDialog";
import { MyTemplatesManager } from "@/components/templates/MyTemplatesManager";
import { LayoutCoverChoice } from "@/components/templates/LayoutCoverChoice";
import { applyLayoutToOwnedCards, readLayoutForApplication, updateOwnedLayout } from "@/lib/layoutTemplateActions";

export default function GlobalLayoutTemplates() {
  const { user, isAdmin } = useAuth();
  const canManageLayouts = isAdmin && user?.email?.toLowerCase() === PERMANENT_SUPER_ADMIN_EMAIL;
  const [searchParams, setSearchParams] = useSearchParams();
  const [editing, setEditing] = useState<CardTemplate | null>(null);
  const [deleting, setDeleting] = useState<CardTemplate | null>(null);
  const { templates, loading, loadTemplates, deleteTemplate } = useTemplates();
  const [cards, setCards] = useState<Tables<"cards">[]>([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [sourceId, setSourceId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [preview, setPreview] = useState<CardTemplate | null>(null);
  const [pending, setPending] = useState<{ template: CardTemplate; action: "apply" | "update" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [keepCover, setKeepCover] = useState(true);
  const [targetId, setTargetId] = useState("");
  const [allCards, setAllCards] = useState(false);
  const source = cards.find(card => card.id === sourceId);
  // A layout changes one card. Only the admin account may choose every card, and must tick it each time.
  const isAdminAccount = user?.email?.toLowerCase() === PERMANENT_SUPER_ADMIN_EMAIL;
  const target = cards.find(card => card.id === (targetId || sourceId));
  const applyAll = isAdminAccount && allCards;
  const openApply = useCallback((template: CardTemplate) => {
    setKeepCover(true);
    setTargetId("");
    setAllCards(false);
    setPending({ template, action: "apply" });
  }, []);

  const loadCards = useCallback(async () => {
    if (!user) { setCardsLoading(false); return; }
    setCardsLoading(true);
    setError(null);
    const { data, error: readError } = await supabase.from("cards").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (readError) setError("Couldn't load your cards. Please refresh to try again.");
    else {
      setCards(data ?? []);
      setSourceId(current => data?.some(card => card.id === current) ? current : data?.[0]?.id ?? "");
    }
    setCardsLoading(false);
  }, [user?.id]);
  useEffect(() => { void loadCards(); }, [loadCards]);

  const confirm = async () => {
    if (!pending || !user || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (pending.action === "apply") {
        if (!applyAll && !target) throw new Error("Choose the card to change.");
        const count = await applyLayoutToOwnedCards(pending.template, user.id, keepCover, applyAll ? null : target!.id);
        toast.success(applyAll ? `Layout applied and linked to all ${count} of your cards.` : `Layout applied to ${target!.full_name}. Your other cards were not changed.`);
      } else {
        if (!source) throw new Error("Choose a source card.");
        await updateOwnedLayout(pending.template, source, user.id);
        toast.success("Layout updated. Linked cards now follow the new design.");
      }
      setPending(null);
      await Promise.all([loadCards(), loadTemplates()]);
    } catch { setError("Couldn't save this layout change. Please try again."); }
    finally { setBusy(false); }
  };

  const applyId = searchParams.get("apply");
  const selectedLayout = useQuery({
    queryKey: ["layout-application-selection", user?.id, applyId],
    enabled: !!user && !!applyId && !loading && !cardsLoading,
    queryFn: () => readLayoutForApplication(applyId!),
    retry: false,
  });

  useEffect(() => {
    if (!applyId || loading || cardsLoading) return;
    if (selectedLayout.isSuccess) {
      setError(null);
      openApply(selectedLayout.data);
    } else if (selectedLayout.isError) {
      setError(selectedLayout.error.message);
    } else return;
    setSearchParams(previous => {
      const next = new URLSearchParams(previous);
      next.delete("apply");
      return next;
    }, { replace: true });
  }, [applyId, loading, cardsLoading, selectedLayout.isSuccess, selectedLayout.isError, selectedLayout.data, selectedLayout.error, setSearchParams, openApply]);

  const own = templates.filter(template => template.owner_id === user?.id);
  const shared = templates.filter(template => template.owner_id !== user?.id);
  const renderTemplates = (items: CardTemplate[]) => <div className="grid gap-5 sm:grid-cols-2">
    {items.map(template => {
      const linked = cards.filter(card => card.linked_template_id === template.id).length;
      const photo = template.thumbnail_url || template.layout_data.cover_url;
      return <article key={template.id} className="overflow-hidden rounded-lg border border-primary/35 bg-card glass-shimmer">
        {photo ? <img src={photo} alt="" className="aspect-[3/1] w-full object-cover" loading="lazy" /> : <div className="relative flex aspect-[3/1] items-center justify-center overflow-hidden"><img src={atelierBg} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /><div className="absolute inset-0 bg-black/40" /><LayoutTemplate className="relative h-10 w-10 text-primary drop-shadow" /></div>}
        <div className="space-y-4 p-4 sm:p-5">
          <div><h3 className="break-words text-lg font-semibold text-foreground">{template.name}</h3>{template.description && <p className="mt-1 break-words text-sm text-muted-foreground">{template.description}</p>}</div>
          <div className="flex flex-wrap items-center gap-3 text-sm"><span className="capitalize text-muted-foreground">{template.visibility}</span><span className="flex items-center gap-1.5 text-primary"><Link2 className="h-4 w-4" />{linked} of your cards linked</span></div>
          <div className="flex w-full flex-nowrap gap-1">
            <Button variant="outline" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm" onClick={() => setPreview(template)}><Eye className="h-4 w-4" />View</Button>
            <Button className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm" disabled={!cards.length || cardsLoading} onClick={() => openApply(template)}><Link2 className="h-4 w-4" />Apply</Button>
            {canManageLayouts && <><Button variant="outline" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm" onClick={() => setEditing(template)}><Pencil className="h-4 w-4" />Edit</Button><Button variant="ghost" className="min-h-11 min-w-11 flex-1 gap-1 px-1 text-xs sm:text-sm text-destructive" onClick={() => setDeleting(template)}><Trash2 className="h-4 w-4" />Delete</Button></>}
          </div>
        </div>
      </article>;
    })}
  </div>;

  return <main className="relative isolate min-h-screen overflow-x-hidden bg-background px-4 py-6 pb-24 text-foreground sm:px-8">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <img src={atelierBg} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-background/75 to-background/95" />
    </div>
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-center gap-3"><PageBackButton /><div className="min-w-0 flex-1"><h1 className="text-2xl font-bold sm:text-3xl">Global Layout Templates</h1><p className="mt-1 text-sm text-muted-foreground">{own.length} saved layouts · {cards.length} cards</p></div><Button variant="outline" className="min-h-11 gap-2" disabled={loading || cardsLoading} onClick={() => { void loadCards(); void loadTemplates(); }}><RefreshCw className={`h-4 w-4 ${loading || cardsLoading ? "animate-spin" : ""}`} />Refresh</Button></header>
      <section className="space-y-4 rounded-lg border border-primary/25 bg-background/60 p-5 backdrop-blur-md" aria-label="Layout source">
        <Label htmlFor="layout-source">Source card</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={sourceId} onValueChange={setSourceId} disabled={cardsLoading || !cards.length}><SelectTrigger id="layout-source" className="min-h-12 sm:max-w-sm"><SelectValue placeholder={cardsLoading ? "Loading cards…" : "Choose your card"} /></SelectTrigger><SelectContent>{cards.map(card => <SelectItem key={card.id} value={card.id}>{card.full_name} · {card.custom_slug || card.slug}</SelectItem>)}</SelectContent></Select>
          {source && <Button asChild variant="outline" className="min-h-11 gap-2"><Link to={`/cards/${source.id}/edit`}><Pencil className="h-4 w-4" />Edit source layout</Link></Button>}
          <Button className="min-h-11 gap-2" disabled={!source} onClick={() => setSaveOpen(true)}><Plus className="h-4 w-4" />Create layout</Button>
        </div>
        {!cardsLoading && !cards.length && !error && <p className="text-sm text-muted-foreground">No source cards yet.</p>}
      </section>
      {error && !pending && <p role="alert" className="text-destructive">{error}</p>}
      {applyId && selectedLayout.isFetching && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading selected layout…</p>}
      {loading ? <Loader2 aria-label="Loading layouts" className="mx-auto h-8 w-8 animate-spin text-primary" /> : <>
        <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">My shared layouts</h2><Button variant="outline" className="min-h-11 gap-2" onClick={() => setManageOpen(true)}><Pencil className="h-4 w-4" />Manage layouts</Button></div>{own.length ? renderTemplates(own) : <p className="py-6 text-muted-foreground">No saved layouts yet.</p>}</section>
        {shared.length > 0 && <section className="space-y-4"><h2 className="text-xl font-semibold">Available shared layouts</h2>{renderTemplates(shared)}</section>}
      </>}
    </div>
    {source && <SaveTemplateDialog open={saveOpen} onOpenChange={setSaveOpen} card={source} onSaved={() => { void loadTemplates(); }} />}
    <EditTemplateDialog template={editing} open={!!editing && canManageLayouts} onOpenChange={value => { if (!value) { setEditing(null); void loadTemplates(); } }} />
    <AlertDialog open={!!deleting && canManageLayouts} onOpenChange={value => { if (!value && !busy) setDeleting(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this template?</AlertDialogTitle><AlertDialogDescription>Delete “{deleting?.name}”? This cannot be undone. Existing cards will not be deleted.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel><Button variant="destructive" disabled={busy} onClick={async () => { if (!deleting || !canManageLayouts || busy) return; setBusy(true); try { if (await deleteTemplate(deleting.id)) { setDeleting(null); await loadTemplates(); } } finally { setBusy(false); } }}>Delete Template</Button></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
    <MyTemplatesManager open={manageOpen} onOpenChange={value => { setManageOpen(value); if (!value) void loadTemplates(); }} />
    <TemplatePreviewDialog template={preview} open={!!preview} onOpenChange={value => { if (!value) setPreview(null); }} selectLabel="Apply" onSelect={template => { setPreview(null); openApply(template); }} />
    <AlertDialog open={!!pending} onOpenChange={value => { if (!value && !busy) { setPending(null); setError(null); } }}><AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
      <AlertDialogHeader>
        <AlertDialogTitle>{pending?.action === "apply" ? (applyAll ? `Apply “${pending.template.name}” to all ${cards.length} cards?` : `Apply “${pending.template.name}” to one card?`) : `Update “${pending?.template.name}”?`}</AlertDialogTitle>
        <AlertDialogDescription>{pending?.action === "apply" ? `${applyAll ? "All your cards" : "Only the card chosen below"} will change and follow future layout updates. ${applyAll ? "" : "Your other cards stay as they are. "}Design, theme and showcase content are replaced; names, title, subtitle, description, contacts and payment details stay unchanged.` : `Use the saved design of ${source?.full_name ?? "your source card"}. Personal branding and contacts stay unchanged.`}</AlertDialogDescription>
      </AlertDialogHeader>
      {pending?.action === "apply" && <>
        {!applyAll && <div className="space-y-2">
          <Label htmlFor="layout-target">Card to change</Label>
          <Select value={target?.id ?? ""} onValueChange={setTargetId} disabled={busy}><SelectTrigger id="layout-target" className="min-h-12"><SelectValue placeholder="Choose your card" /></SelectTrigger><SelectContent>{cards.map(card => <SelectItem key={card.id} value={card.id}>{card.full_name} · {card.custom_slug || card.slug}</SelectItem>)}</SelectContent></Select>
        </div>}
        {isAdminAccount && cards.length > 1 && <label className="flex min-h-11 items-center gap-3 rounded-xl border border-primary/25 p-3 text-sm"><Checkbox checked={allCards} disabled={busy} onCheckedChange={value => setAllCards(value === true)} />Apply to all my cards</label>}
        <LayoutCoverChoice keepCover={keepCover} onChange={setKeepCover} currentCover={target?.cover_url} layoutCover={pending.template.layout_data.cover_url} allCards={applyAll} disabled={busy} />
      </>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel><Button onClick={confirm} disabled={busy || (pending?.action === "apply" && !applyAll && !target)} className="min-h-11 gap-2">{busy && <Loader2 className="h-4 w-4 animate-spin" />}{pending?.action === "apply" ? (applyAll ? "Apply to all my cards" : "Apply to this card") : "Update linked layout"}</Button></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </main>;
}