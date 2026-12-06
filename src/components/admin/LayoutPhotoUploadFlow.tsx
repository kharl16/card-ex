import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { uploadOptimizedFile } from "@/lib/images";

type Draft = { file: File; preview: string; title: string; status: "ready" | "preparing" | "uploading" | "saving" | "saved" | "error"; error?: string; uploadedUrl?: string };
const labels = { ready: "Ready to save", preparing: "Preparing photo…", uploading: "Uploading photo…", saving: "Saving to library…", saved: "Saved to library", error: "Not saved" };
// Same-tab drafts survive the auth guard unmounting this page. Never persisted to disk.
const pendingDrafts = new Map<string, Draft[]>();

export default function LayoutPhotoUploadFlow({ userId, onSaved, onBusyChange }: { userId: string; onSaved: () => Promise<void>; onBusyChange: (busy: boolean) => void }) {
  const [drafts, setDrafts] = useState<Draft[]>(() => pendingDrafts.get(userId) ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set(drafts.map((d) => d.preview)));
  const saving = useRef(false);
  useEffect(() => {
    if (drafts.some((d) => d.status !== "saved")) pendingDrafts.set(userId, drafts);
    else pendingDrafts.delete(userId);
  }, [drafts, userId]);
  useEffect(() => () => {
    const retained = new Set((pendingDrafts.get(userId) ?? []).map((d) => d.preview));
    urls.current.forEach((url) => { if (!retained.has(url)) URL.revokeObjectURL(url); });
  }, [userId]);

  const choose = (files: FileList | null) => {
    const messages: string[] = [];
    const next: Draft[] = [];
    for (const file of Array.from(files ?? [])) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { messages.push(`${file.name}: choose JPEG, PNG or WebP.`); continue; }
      if (file.size > 10 * 1024 * 1024) { messages.push(`${file.name}: maximum size is 10MB.`); continue; }
      const preview = URL.createObjectURL(file);
      urls.current.add(preview);
      next.push({ file, preview, title: file.name.replace(/\.[^.]+$/, ""), status: "ready" });
    }
    setError(messages.join(" "));
    setDrafts((old) => [...old, ...next]);
    if (input.current) input.current.value = "";
  };
  const patch = (preview: string, changes: Partial<Draft>) => setDrafts((old) => old.map((d) => d.preview === preview ? { ...d, ...changes } : d));
  const save = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true); onBusyChange(true); setError("");
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || session?.user.id !== userId) { setError("Your sign-in has ended. Sign in again to save your photos; keep this page open to retain your selection."); return; }
      for (const draft of drafts.filter((d) => d.status !== "saved")) {
        try {
          let url = draft.uploadedUrl;
          if (!url) {
            const uploaded = await uploadOptimizedFile(draft.file, { bucket: "media", folder: "layout-backgrounds", kind: "cover", onStage: (stage) => patch(draft.preview, { status: stage === "uploaded" ? "saving" : stage }) });
            url = uploaded.publicUrl;
            patch(draft.preview, { uploadedUrl: url });
          }
          patch(draft.preview, { status: "saving", error: undefined });
          const { error: saveError } = await supabase.from("layout_background_photos").insert({ url, title: draft.title.trim() || null, created_by: userId });
          if (saveError) throw saveError;
          patch(draft.preview, { status: "saved" });
        } catch (e) { patch(draft.preview, { status: "error", error: e instanceof Error ? e.message : "Photo could not be saved. Try again." }); }
      }
      await onSaved();
    } catch (e) {
      setError(e instanceof Error ? `${e.message} Please try again; your selected photos are kept.` : "Could not refresh your sign-in or photo library. Please try again; your selected photos are kept.");
    } finally { saving.current = false; setBusy(false); onBusyChange(false); }
  };
  const completed = drafts.filter((d) => d.status === "saved").length;
  const pending = drafts.some((d) => d.status !== "saved");
  return <section className="space-y-5 border-y border-primary/30 py-5" aria-label="Upload layout photos">
    <ol className="grid grid-cols-3 gap-2 text-sm font-medium text-muted-foreground" aria-label="Photo upload steps">
      <li className="text-primary">1. Choose photos</li><li className={drafts.length ? "text-primary" : ""}>2. Preview</li><li className={completed ? "text-primary" : ""}>3. Save</li>
    </ol>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" disabled={busy} onChange={(e) => choose(e.target.files)} aria-label="Choose background photos" />
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" className="min-h-12 gap-2" disabled={busy} onClick={() => input.current?.click()}><ImagePlus className="h-5 w-5" />Choose photos</Button>
      <p className="text-sm text-muted-foreground">JPEG, PNG or WebP · up to 10MB each</p>
    </div>
    {error && <div role="alert" className="space-y-2 text-destructive"><p>{error}</p>{error.includes("sign-in") && <Button variant="outline" asChild><a href="/auth?redirect=%2Fadmin%2Flayout-backgrounds" target="_blank" rel="noopener noreferrer">Sign in again</a></Button>}</div>}
    {drafts.length > 0 && <>
      <h2 className="text-lg font-semibold">Preview before saving</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {drafts.map((d) => <article key={d.preview} className="overflow-hidden rounded-lg border border-primary/40 bg-card">
          <img src={d.preview} alt={d.title || d.file.name} className="aspect-[3/2] w-full object-cover" />
          <div className="space-y-3 p-4">
            <Label htmlFor={d.preview}>Photo name</Label>
            <Input id={d.preview} value={d.title} maxLength={120} className="h-12 text-base" disabled={busy || d.status === "saved"} onChange={(e) => patch(d.preview, { title: e.target.value })} />
            <p className="text-sm text-muted-foreground">{d.file.name} · {(d.file.size / (1024 * 1024)).toFixed(1)} MB</p>
            <p role="status" className="flex items-center gap-2 text-primary">{d.status === "saved" ? <Check className="h-5 w-5" /> : busy && d.status !== "ready" && d.status !== "error" ? <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" /> : null}{labels[d.status]}</p>
            {d.error && <p role="alert" className="text-sm text-destructive">{d.error}</p>}
            {d.status !== "saved" && <Button variant="ghost" className="min-h-11 gap-2" disabled={busy} onClick={() => { URL.revokeObjectURL(d.preview); urls.current.delete(d.preview); setDrafts((old) => old.filter((x) => x.preview !== d.preview)); }}><Trash2 className="h-4 w-4" />Remove selection</Button>}
          </div>
        </article>)}
      </div>
      <div role="status" aria-live="polite" className="space-y-2">
        <p>{completed} of {drafts.length} photos saved</p>
        <progress className="h-2 w-full accent-primary" max={drafts.length} value={completed} aria-label="Photos saved" />
      </div>
      {pending ? <Button className="min-h-12 w-full gap-2 sm:w-auto" disabled={busy} onClick={() => void save()}>{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}{busy ? "Saving photos…" : drafts.some((d) => d.status === "error") ? "Retry unsaved photos" : "Save photos to library"}</Button> : <p className="text-primary">Photos saved. Choose a scene for a template below.</p>}
    </>}
  </section>;
}