import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, LogIn, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { PageBackButton } from "@/components/PageBackButton";
import LayoutPhotoUploadFlow from "@/components/admin/LayoutPhotoUploadFlow";
import { getRenderUrl } from "@/lib/images";
import { applyTemplateBackground } from "@/lib/layoutBackground";
import { TemplatePreviewDialog } from "@/components/templates/TemplatePreviewDialog";
import type { CardTemplate } from "@/hooks/useTemplates";

type Photo = { id: string; url: string; title: string | null };
type Template = CardTemplate;

export function LayoutBackgroundSignInPrompt() {
  return <main className="min-h-screen bg-background px-4 py-10 text-foreground">
    <div className="mx-auto max-w-lg space-y-5">
      <PageBackButton to="/" />
      <h1 className="text-3xl font-bold">Layout Backgrounds</h1>
      <h2 className="text-xl font-semibold text-primary">Sign in to add your photos</h2>
      <p className="text-base text-muted-foreground">Use your super-admin account. After sign-in, you’ll return here to choose photos, preview them and save them to your library.</p>
      <Button asChild className="min-h-12 w-full gap-2"><a href="/auth?redirect=%2Fadmin%2Flayout-backgrounds"><LogIn className="h-5 w-5" />Sign in to continue</a></Button>
    </div>
  </main>;
}

export default function AdminLayoutBackgrounds() {
  const { user, isSuperAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ template: Template; url: string | null } | null>(null);

  const load = useCallback(async () => {
    const [p, t] = await Promise.all([
      supabase.from("layout_background_photos").select("id,url,title").order("created_at", { ascending: false }),
      supabase.from("card_templates").select("*").eq("is_global", true).order("name"),
    ]);
    if (p.error) toast.error(p.error.message);
    if (t.error) toast.error(t.error.message);
    setPhotos(p.data ?? []);
    setTemplates((t.data ?? []) as unknown as Template[]);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user && isSuperAdmin) void load();
  }, [authLoading, user, isSuperAdmin, load]);

  const setTemplatePhoto = async (template: Template, url: string | null) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.from("card_templates")
        .update({ layout_data: applyTemplateBackground(template.layout_data as unknown as Record<string, unknown>, url) as never })
        .eq("id", template.id).select("id").single();
      if (error || !data) throw error ?? new Error("The scene was not saved. Please check your access and try again.");
      toast.success(url ? `“${template.name}” now uses this scene` : `“${template.name}” uses its cover scene again`);
      await load();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The scene could not be saved. Please try again.");
      return false;
    } finally { setBusy(false); }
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
  if (!user) return <LayoutBackgroundSignInPrompt />;
  if (!isSuperAdmin) return <div className="mx-auto max-w-lg space-y-4 px-4 py-10"><PageBackButton to="/dashboard" /><h1 className="text-2xl font-bold">Layout Backgrounds</h1><p className="text-muted-foreground">This photo library is available to super admins only. If you just signed in, please wait while your access is checked.</p><Button variant="outline" onClick={() => navigate("/dashboard")}>Back to dashboard</Button></div>;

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

        <LayoutPhotoUploadFlow userId={user.id} onSaved={load} onBusyChange={setBusy} />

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
                    <Button variant="outline" type="button" disabled={busy} onClick={() => setPreview({ template: t, url: null })}
                      className={`flex h-24 min-w-[72px] items-center justify-center rounded-xl border-2 px-2 text-xs text-muted-foreground ${!selected ? "border-primary" : "border-border"}`}>
                      Cover scene
                    </Button>
                    {photos.map((p) => (
                      <Button variant="outline" key={p.id} type="button" disabled={busy} aria-label={`Preview ${p.title || "photo"} for ${t.name}`}
                        onClick={() => setPreview({ template: t, url: p.url })}
                        className={`relative h-24 min-w-[72px] overflow-hidden rounded-xl border-2 p-0 ${selected === p.url ? "border-primary" : "border-border"}`}>
                        <img src={getRenderUrl(p.url, "cover", "default")} alt="" className="h-full w-[72px] object-cover" loading="lazy" />
                        {selected === p.url && <Check className="absolute right-1 top-1 h-5 w-5 rounded-full bg-primary p-0.5 text-primary-foreground" />}
                      </Button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <TemplatePreviewDialog
        template={preview ? { ...preview.template, layout_data: applyTemplateBackground(preview.template.layout_data as unknown as Record<string, unknown>, preview.url) as unknown as CardTemplate["layout_data"] } : null}
        open={!!preview}
        onOpenChange={(open) => { if (!open) setPreview(null); }}
        onSelect={async () => preview ? setTemplatePhoto(preview.template, preview.url) : false}
        selectLabel="Save scene"
      />
    </div>
  );
}

function currentUrl(t: Template): string | null {
  const theme = (t.layout_data?.theme ?? {}) as { backgroundType?: string; backgroundPhotoUrl?: string };
  return theme.backgroundType === "photo" ? theme.backgroundPhotoUrl ?? null : null;
}
