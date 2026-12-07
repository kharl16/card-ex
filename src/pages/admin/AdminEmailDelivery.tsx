import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Mail, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Row = {
  id: string; kind: string; recipient: string | null; status: string; error: string | null;
  is_test: boolean; sent_at: string; status_updated_at: string;
};

const LABEL: Record<string, { text: string; cls: string }> = {
  sent: { text: "Sent – waiting", cls: "bg-muted text-foreground" },
  delayed: { text: "Delayed", cls: "bg-amber-500/20 text-amber-300" },
  delivered: { text: "Delivered", cls: "bg-emerald-500/20 text-emerald-300" },
  opened: { text: "Opened", cls: "bg-emerald-500/30 text-emerald-200" },
  clicked: { text: "Clicked", cls: "bg-primary/30 text-primary" },
  bounced: { text: "Bounced", cls: "bg-destructive/25 text-destructive" },
  complained: { text: "Marked spam", cls: "bg-destructive/25 text-destructive" },
  failed: { text: "Failed", cls: "bg-destructive/25 text-destructive" },
};

const when = (d: string) => new Date(d).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });

export default function AdminEmailDelivery() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    if (loading) return;
    if (!user) { setAllowed(false); return; }
    let active = true;
    void supabase.rpc("is_super_admin", { _user_id: user.id }).then(({ data }) => { if (active) setAllowed(!!data); });
    return () => { active = false; };
  }, [user, loading]);

  const q = useQuery({
    queryKey: ["free-access-email-log"],
    enabled: allowed === true,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).from("free_access_email_log")
        .select("id,kind,recipient,status,error,is_test,sent_at,status_updated_at").order("sent_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data as Row[];
    },
  });

  if (allowed === null) return <div className="mx-auto max-w-4xl space-y-4 px-4 py-8"><Skeleton className="h-10 w-64" /><Skeleton className="h-80" /></div>;
  if (!allowed) return <Navigate to="/dashboard" replace />;

  const rows = q.data ?? [];
  const count = (s: string[]) => rows.filter((r) => s.includes(r.status)).length;

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-11 w-11" asChild aria-label="Back to Super Admin Console">
            <Link to="/superadmin"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">Trial Email Delivery</h1>
            <p className="text-base text-muted-foreground">See whether reminder and ended emails reached cardholders.</p>
          </div>
          <Button variant="outline" className="h-11 gap-2" onClick={() => void q.refetch()} disabled={q.isFetching}>
            <RefreshCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Sent", rows.length], ["Delivered", count(["delivered", "opened", "clicked"])], ["Waiting", count(["sent", "delayed"])], ["Problems", count(["bounced", "complained", "failed"])]].map(([l, n]) => (
            <Card key={l as string}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{l}</p><p className="text-3xl font-bold">{n}</p></CardContent></Card>
          ))}
        </div>

        {q.isLoading ? <Skeleton className="h-64" /> : q.isError ? (
          <Card><CardContent className="p-6 text-base">Could not load the delivery list. <Button variant="link" onClick={() => void q.refetch()}>Try again</Button></CardContent></Card>
        ) : rows.length === 0 ? (
          <Card><CardContent className="flex items-center gap-3 p-6 text-base text-muted-foreground"><Mail className="h-5 w-5" /> No trial emails have been sent since tracking started.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => {
              const l = LABEL[r.status] ?? { text: r.status, cls: "bg-muted" };
              return (
                <Card key={r.id}><CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all text-base font-semibold">{r.recipient ?? "Unknown address"}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.kind === "reminder" ? "2-days-left reminder" : "Free week ended"}{r.is_test ? " · Test" : ""} · Sent {when(r.sent_at)}
                    </p>
                    {r.error && <p className="text-sm text-destructive">{r.error}</p>}
                  </div>
                  <div className="flex flex-col items-start sm:items-end">
                    <Badge className={`px-3 py-1 text-sm ${l.cls}`}>{l.text}</Badge>
                    {r.status !== "sent" && <span className="mt-1 text-xs text-muted-foreground">Updated {when(r.status_updated_at)}</span>}
                  </div>
                </CardContent></Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
