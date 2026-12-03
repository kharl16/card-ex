import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { RefreshCw, Globe2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const LIBRARIES = [
  { table: "global_brochures", label: "Brochures", path: "/admin/global-brochures" },
  { table: "global_product_images", label: "Products", path: "/admin/global-products" },
  { table: "global_package_images", label: "Packages", path: "/admin/global-packages" },
  { table: "global_testimony_images", label: "Testimonies", path: "/admin/global-testimonies" },
  { table: "global_videos", label: "Videos", path: "/admin/global-videos" },
  { table: "global_cover_photos", label: "Cover Photos", path: "/admin/global-cover-photos" },
] as const;

type Counts = Record<string, { live: number; total: number }>;

async function fetchCounts(): Promise<Counts> {
  const results = await Promise.all(
    LIBRARIES.map(async ({ table }) => {
      const t = table as any;
      const [all, live] = await Promise.all([
        supabase.from(t).select("id", { count: "exact", head: true }),
        supabase.from(t).select("id", { count: "exact", head: true }).eq("is_active", true),
      ]);
      if (all.error) throw all.error;
      if (live.error) throw live.error;
      return [table, { live: live.count ?? 0, total: all.count ?? 0 }] as const;
    }),
  );
  return Object.fromEntries(results);
}

export function GlobalItemsOverview() {
  const navigate = useNavigate();
  const { data, isLoading, isError, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["global-items-overview"],
    queryFn: fetchCounts,
  });

  return (
    <section aria-label="Global items" className="rounded-2xl border border-primary/40 bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <Globe2 className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-foreground">Global items</h2>
          <p className="text-sm text-muted-foreground">
            Library totals{dataUpdatedAt ? ` · updated ${new Date(dataUpdatedAt).toLocaleTimeString()}` : ""}
          </p>
        </div>
        <Button variant="outline" className="min-h-[44px] gap-2" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>
      {isError ? (
        <p className="text-sm text-destructive">Couldn't load the counts. Tap Refresh to try again.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {LIBRARIES.map(({ table, label, path }) => {
            const c = data?.[table];
            return (
              <button
                key={table}
                type="button"
                onClick={() => navigate(path)}
                className="min-h-[88px] rounded-xl border border-primary/25 bg-background/60 p-3 text-left transition-colors hover:border-primary/60"
              >
                <span className="block text-sm text-muted-foreground">{label}</span>
                <span className="block text-3xl font-bold text-primary tabular-nums">
                  {isLoading ? "…" : c?.live ?? 0}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {isLoading ? "\u00a0" : `${table === "global_cover_photos" ? "active" : "live"} · ${c?.total ?? 0} total`}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
