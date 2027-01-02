import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Never forward the visitor's session or use elevated credentials on public reads.
// cards_public owns the published / active-account / free-access visibility rule.
export function publicCardClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}