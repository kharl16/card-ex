import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBackButton } from "@/components/PageBackButton";
import AdminPhotoUploader from "@/components/admin/AdminPhotoUploader";
import { getRenderUrl, uploadOptimizedFile } from "@/lib/images";
import { applyTemplateBackground } from "@/lib/layoutBackground";

type Photo = { id: string; url: string; title: string | null };
type Template = { id: string; name: string; layout_data: Record<string, unknown> | null };

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function AdminLayoutBackgrounds() {
  const { user, isSuperAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");

  const load = useCallback(async () => {
    const [p, t] = await Promise.all([
      supabase.from("layout_background_photos").select("id,url,title").order("created_at", { ascending: false }),
      supabase.from("card_templates").select("id,name,layout_data").eq("is_global", true).order("name"),
    ]);
    if (p.error) toast.error(p.error.message);
    if (t.error) toast.error(t.error.message);
    setPhotos(p.data ?? []);
    setTemplates((t.data ?? []) as Template[]);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isSuperAdmin) { toast.error("Super admin access required"); navigate("/dashboard"); return; }
    void load();
  }, [authLoading, isSuperAdmin, navigate, load]);

  const onFilesSelected = async (files: FileList | null) => {
    if (!files?.length || !user) return;
    setBusy(true);
    let added = 0;
    for (const file of Array.from(files)) {
      if (!ALLOWED.includes(file.type)) { toast.error(`${file.name}: only JPEG, PNG or WebP`); continue; }
      if (file.size > MAX_FILE_SIZE) { toast.error(`${file.name}: maximum 10MB`); continue; }
      try {
        const { publicUrl } = await uploadOptimizedFile(file, { bucket: "media", folder: "layout-backgrounds", kind: "cover" });
        const { error } = await supabase.from("layout_background_photos").insert({ url: publicUrl, title: title.trim() || null, created_by: user.id });
        if (error) throw error;
        added++;
      } catch (e) { toast.error(`${file.name}: ${(e as Error).message || "Upload failed"}`); }
    }
    setBusy(false);
    if (added) { setTitle(""); toast.success(`${added} background photo${added === 1 ? "" : "s"} added`); await load(); }
  };

  const setTemplatePhoto = async (template: Template, url: string | null) => {
    setBusy(true);
    const { error } = await supabase.from("card_templates")
      .update({ layout_data: applyTemplateBackground(template.layout_data, url) as never })
      .eq("id", template.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success(url ? `“${template.name}” now uses this scene` : `“${template.name}” uses its cover scene again`); await load(); }
  };

  const remove = async (photo: Photo) => {
    const inUse = templates.filter((t) => currentUrl(t) === photo.url);
    if (!confirm(inUse.length ? `Remove this photo? ${inUse.length} template(s) using it will go back to their cover scene.` : "Remove this background photo?")) return;
    setBusy(true);
    for (const t of inUse) await setTemplatePhoto(t, null);
    const { error } = await supabase.from("layout_background_photos").delete().eq("id", photo.id);
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success("Background photo removed"); await load(); }
  };

  if (authLoading) return <div className="p-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
        <div className="flex items-start gap-3">
          <PageBackButton to="/admin/cards" />
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Layout Backgrounds</h1>
            <p className="mt-1 text-sm text-muted-foreground">Upload photos, then choose which one each Global Layout Template shows behind the card.</p>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-primary/40 bg-card p-4">
          <div className="space-y-1.5">
            <Label htmlFor="layout-bg-title">Name for the next upload (optional)</Label>
            <Input id="layout-bg-title" className="h-12 text-base" value={title} maxLength={120} disabled={busy}
              onChange={(e) => setTitle(e.target.value)} placeholder="Night city skyline" />
          </div>
          <AdminPhotoUploader busy={busy} onFilesSelected={onFilesSelected} label="Upload background photos" />
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Photo library ({photos.length})</h2>
          {photos.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border py-10 text-center text-muted-foreground">No background photos yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p) => (
                <div key={p.id} className="space-y-2 rounded-2xl border border-primary/30 bg-card p-2">
                  <img src={getRenderUrl(p.url, "cover", "default")} alt={p.title || "Background photo"} className="aspect-[3/4] w-full rounded-xl object-cover" loading="lazy" />
                  <p className="truncate px-1 text-sm text-foreground">{p.title || "Untitled"}</p>
                  <Button size="sm" variant="outline" className="h-11 w-full gap-1.5 text-destructive" disabled={busy} onClick={() => void remove(p)}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Templates</h2>
          <p className="text-sm text-muted-foreground">Cards linked to a template get the new scene automatically.</p>
          <div className="space-y-4">
            {templates.map((t) => {
              const selected = currentUrl(t);
              return (
                <div key={t.id} className="space-y-3 rounded-2xl border border-primary/30 bg-card p-4">
                  <p className="font-medium text-foreground">{t.name}</p>
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    <button type="button" disabled={busy} onClick={() => void setTemplatePhoto(t, null)}
                      className={`flex h-24 min-w-[72px] items-center justify-center rounded-xl border-2 px-2 text-xs text-muted-foreground ${!selected ? "border-primary" : "border-border"}`}>
                      Cover scene
                    </button>
                    {photos.map((p) => (
                      <button key={p.id} type="button" disabled={busy} aria-label={`Use ${p.title || "photo"} for ${t.name}`}
                        onClick={() => void setTemplatePhoto(t, p.url)}
                        className={`relative h-24 min-w-[72px] overflow-hidden rounded-xl border-2 ${selected === p.url ? "border-primary" : "border-border"}`}>
                        <img src={getRenderUrl(p.url, "cover", "default")} alt="" className="h-full w-[72px] object-cover" loading="lazy" />
                        {selected === p.url && <Check className="absolute right-1 top-1 h-5 w-5 rounded-full bg-primary p-0.5 text-primary-foreground" />}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function currentUrl(t: Template): string | null {
  const theme = (t.layout_data?.theme ?? {}) as { backgroundType?: string; backgroundPhotoUrl?: string };
  return theme.backgroundType === "photo" ? theme.backgroundPhotoUrl ?? null : null;
}
