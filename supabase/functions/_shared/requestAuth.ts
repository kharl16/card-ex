import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { json, serviceClient } from "./adminAuth.ts";

export async function requireMember(
  req: Request,
): Promise<{ userId: string; service: SupabaseClient } | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const userClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    },
  );
  const { data, error } = await userClient.auth.getUser(authHeader.slice(7));
  const userId = data?.user?.id;
  if (error || !userId || data.user?.is_anonymous) return json({ error: "Unauthorized" }, 401);
  return { userId, service: serviceClient() };
}

/** Hourly per-member limit for metered endpoints. Fails closed on storage errors. */
export async function consumeMemberRateLimit(
  service: SupabaseClient,
  userId: string,
  endpoint: string,
  maximum: number,
): Promise<boolean> {
  const { data: existing, error } = await service
    .from("rate_limits")
    .select("event_count, window_start")
    .eq("ip_hash", `member:${endpoint}`)
    .eq("card_id", userId)
    .maybeSingle();
  if (error) return false;

  if (!existing || new Date(existing.window_start).getTime() < Date.now() - 60 * 60 * 1000) {
    const { error: upsertError } = await service.from("rate_limits").upsert({
      ip_hash: `member:${endpoint}`,
      card_id: userId,
      event_count: 1,
      window_start: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "ip_hash,card_id" });
    return !upsertError;
  }
  if (existing.event_count >= maximum) return false;

  const { error: updateError } = await service
    .from("rate_limits")
    .update({ event_count: existing.event_count + 1, updated_at: new Date().toISOString() })
    .eq("ip_hash", `member:${endpoint}`)
    .eq("card_id", userId)
    .eq("event_count", existing.event_count);
  return !updateError;
}
