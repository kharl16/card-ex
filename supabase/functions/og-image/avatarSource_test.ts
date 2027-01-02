import { assertEquals } from "https://deno.land/std@0.190.0/testing/asserts.ts";
import { isOwnStorageImage } from "./avatarSource.ts";

const project = "https://abc.supabase.co";

Deno.test("share image fetches only this app's uploaded photos", () => {
  assertEquals(isOwnStorageImage(`${project}/storage/v1/object/public/media/u/a.webp`, project), true);
  for (const url of [
    "https://example.com/storage/v1/object/public/media/a.webp",
    "https://abc.supabase.co.evil.test/storage/v1/object/public/a.webp",
    `${project}/functions/v1/anything`,
    `${project}/storage/v1/object/public/../../../auth/v1/x`,
    "not a url",
  ]) assertEquals(isOwnStorageImage(url, project), false, url);
});
