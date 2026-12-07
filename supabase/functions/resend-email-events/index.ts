// Receives Resend delivery events and updates the free-week email delivery log.
// Caller is verified with the Svix signature Resend sends (RESEND_WEBHOOK_SECRET).
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const SECRET = Deno.env.get("RESEND_WEBHOOK_SECRET");
const STATUS: Record<string, string> = {
  "email.sent": "sent", "email.delivered": "delivered", "email.delivery_delayed": "delayed",
  "email.bounced": "bounced", "email.complained": "complained", "email.opened": "opened",
  "email.clicked": "clicked", "email.failed": "failed",
};
// Later stages never get overwritten by earlier ones arriving out of order.
const RANK: Record<string, number> = { sent: 0, delayed: 1, delivered: 2, opened: 3, clicked: 4, bounced: 5, complained: 5, failed: 5 };

const Body = z.object({ type: z.string(), data: z.object({ email_id: z.string().min(1).max(200) }).passthrough() });

async function verify(id: string, ts: string, body: string, header: string) {
  if (!SECRET) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const raw = Uint8Array.from(atob(SECRET.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${body}`)));
  const expected = btoa(String.fromCharCode(...sig));
  return header.split(" ").some((p) => p.split(",")[1] === expected);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const body = await req.text();
  const ok = await verify(req.headers.get("svix-id") ?? "", req.headers.get("svix-timestamp") ?? "", body,
    req.headers.get("svix-signature") ?? "").catch(() => false);
  if (!ok) return json({ error: "Invalid signature" }, 401);

  let parsed;
  try { parsed = Body.safeParse(JSON.parse(body)); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const status = STATUS[parsed.data.type];
  if (!status) return json({ ignored: true });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: row } = await admin.from("free_access_email_log").select("id,status").eq("resend_id", parsed.data.data.email_id).maybeSingle();
  if (!row) return json({ ignored: true }); // not a free-week email
  if ((RANK[status] ?? 0) < (RANK[(row as { status: string }).status] ?? 0)) return json({ kept: true });
  await admin.from("free_access_email_log").update({ status, status_updated_at: new Date().toISOString() }).eq("id", (row as { id: string }).id);
  return json({ updated: true });
});
