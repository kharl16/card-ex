import { assertRejects } from "https://deno.land/std@0.190.0/testing/asserts.ts";
import { assertPublicRemoteUrl } from "./urlSafety.ts";

Deno.test("remote images require HTTPS", async () => {
  await assertRejects(() => assertPublicRemoteUrl("http://example.com/photo.jpg"));
});

Deno.test("remote images reject local and private destinations", async () => {
  await assertRejects(() => assertPublicRemoteUrl("https://localhost/photo.jpg"));
  await assertRejects(() => assertPublicRemoteUrl("https://service.internal/photo.jpg"));
  await assertRejects(() => assertPublicRemoteUrl("https://127.0.0.1/photo.jpg"));
  await assertRejects(() => assertPublicRemoteUrl("https://192.168.1.20/photo.jpg"));
});
