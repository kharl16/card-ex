// Emails the project owner and cardholder when a visitor books an appointment / sends an inquiry.
// Public callers only pass an appointment id; the function loads the row itself, sends only
// for recent bookings, and claims owner_notified_at first so each inquiry emails once.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { notifyOwner } from "npm:@lovable.dev/email-js@0.12.0";
import { z } from "npm:zod@3.23.8";
import { buildOwnerNotificationText } from "./ownerNotification.ts";

const RESEND_API_KEY = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const DEFAULT_FROM = "Card-Ex <noreply@tagex.app>";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function resolveFrom() {
  const raw = (Deno.env.get("RESEND_FROM_EMAIL") ?? "").trim().replace(/^["'`]|["'`]$/g, "");
  const a = raw.match(/^(.*)<([^>\s]+@[^>\s]+)>$/);
  if (a) return `${a[1].trim() || "Card-Ex"} <${a[2]}>`;
  if (/^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(raw)) return `Card-Ex <${raw}>`;
  return DEFAULT_FROM;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bodySchema = z.object({ appointmentId: z.string().uuid(), trap: z.string().max(200).optional() });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const parsedBody = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsedBody.success) return json({ error: "Invalid request", fields: parsedBody.error.flatten() }, 400);
  const { appointmentId, trap } = parsedBody.data;
  if (!UUID.test(appointmentId)) return json({ error: "Invalid request" }, 400);
  if (trap) return json({ ok: true, skipped: true });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  // Claim: only a fresh, not-yet-notified booking.
  const { data: appt } = await admin.from("card_appointments")
    .update({ owner_notified_at: new Date().toISOString() })
    .eq("id", appointmentId).is("owner_notified_at", null).gte("created_at", since)
    .select("*").maybeSingle();
  if (!appt) return json({ ok: true, skipped: true });

  const { data: card } = await admin.from("cards").select("full_name, user_id").eq("id", appt.card_id).maybeSingle();
  const first = esc(String(card?.full_name ?? "").split(/\s+/)[0] || "there");
  const rows: [string, string | null][] = [
    ["Name", appt.visitor_name], ["Email", appt.visitor_email], ["Phone", appt.visitor_phone],
    ["Purpose", appt.meeting_purpose], ["Date", appt.appointment_date], ["Time", appt.appointment_time],
    ["Message", appt.visitor_message],
  ];
  const filled = rows.filter(([, v]) => v);

  const ownerResult = await notifyOwner(
    {
      subject: "New Card-Ex card inquiry",
      text: buildOwnerNotificationText(card?.full_name, rows),
      replyTo: appt.visitor_email || undefined,
    },
    { apiKey: LOVABLE_API_KEY, idempotencyKey: `card-inquiry-${appointmentId}` },
  );
  console.log("owner notification", JSON.stringify(ownerResult));

  const ownerId = appt.owner_user_id ?? card?.user_id;
  const { data: u } = ownerId ? await admin.auth.admin.getUserById(ownerId) : { data: null };
  const to = u?.user?.email;
  if (!to) return json({ ok: true, skipped: true, ownerNotified: ownerResult.sent === true });

  const subject = `New inquiry from ${String(appt.visitor_name).slice(0, 60)}`;
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#010309;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;"><tr><td align="center">
<table width="100%" style="max-width:560px;background:#0b0d14;border:1px solid rgba(212,175,55,.35);border-radius:16px;">
<tr><td style="padding:28px;text-align:center;"><div style="font-size:13px;letter-spacing:3px;color:#d4af37;">CARD-EX BY TAGEX.APP</div>
<h1 style="margin:14px 0 0;font-size:24px;color:#f3e2b3;">You have a new inquiry</h1></td></tr>
<tr><td style="padding:0 28px;color:#d6d6dc;font-size:17px;line-height:1.6;"><p>Hi ${first}, someone just booked a meeting through your Card-Ex card.</p>
<table width="100%" style="font-size:16px;">${filled.map(([k, v]) => `<tr><td style="color:#8a8a94;padding:6px 12px 6px 0;vertical-align:top;">${k}</td><td style="color:#f3f3f5;padding:6px 0;">${esc(String(v))}</td></tr>`).join("")}</table></td></tr>
<tr><td align="center" style="padding:24px 28px 28px;"><a href="https://tagex.app/dashboard/leads" style="display:inline-block;background:linear-gradient(135deg,#f3e2b3,#d4af37,#b8902a);color:#010309;text-decoration:none;font-weight:700;font-size:18px;padding:16px 32px;border-radius:999px;">View My Leads</a>
<p style="font-size:14px;color:#8a8a94;">Reply to this email to answer ${esc(String(appt.visitor_name))} directly.</p></td></tr>
</table></td></tr></table></body></html>`;
  const text = `New inquiry on your Card-Ex card\n\n${filled.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nView your leads: https://tagex.app/dashboard/leads`;

  if (!RESEND_API_KEY) return json({ ok: true, ownerNotified: ownerResult.sent === true, cardholderNotified: false });

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: resolveFrom(), to: [to], reply_to: appt.visitor_email || undefined, subject, html, text }),
  });
  if (!res.ok) {
    console.error("notify-card-inquiry send failed", res.status, await res.text());
    await admin.from("card_appointments").update({ owner_notified_at: null }).eq("id", appointmentId);
    return json({ ok: false, ownerNotified: ownerResult.sent === true }, 502);
  }
  return json({ ok: true, ownerNotified: ownerResult.sent === true, cardholderNotified: true });
});
