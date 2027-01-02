import { assertEquals, assert } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { publicCardClient } from "./publicCardClient.ts";

Deno.test("public card reads never use elevated credentials or forward a member session", async () => {
  const oldUrl = Deno.env.get("SUPABASE_URL");
  const oldAnon = Deno.env.get("SUPABASE_ANON_KEY");
  const originalFetch = globalThis.fetch;
  Deno.env.set("SUPABASE_URL", "https://public-read-test.supabase.co");
  Deno.env.set("SUPABASE_ANON_KEY", "public-test-key");
  let called = false;
  globalThis.fetch = (input, init) => {
    called = true;
    assert(String(input).includes("/rest/v1/cards_public?"));
    assertEquals(new Headers(init?.headers).get("authorization"), "Bearer public-test-key");
    return Promise.resolve(new Response("[]", { headers: { "content-type": "application/json" } }));
  };
  try {
    const { data, error } = await publicCardClient().from("cards_public").select("id").eq("id", "hidden-card").maybeSingle();
    assert(called);
    assertEquals(error, null);
    assertEquals(data, null);
  } finally {
    globalThis.fetch = originalFetch;
    if (oldUrl === undefined) Deno.env.delete("SUPABASE_URL"); else Deno.env.set("SUPABASE_URL", oldUrl);
    if (oldAnon === undefined) Deno.env.delete("SUPABASE_ANON_KEY"); else Deno.env.set("SUPABASE_ANON_KEY", oldAnon);
  }
});
