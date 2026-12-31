import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildOwnerNotificationText } from "./ownerNotification.ts";

Deno.test("owner inquiry email names the card and includes visitor details", () => {
  const text = buildOwnerNotificationText("Carl's Card", [["Name", "Isabella"], ["Email", "isabella@example.com"], ["Message", "Please call me"]]);
  assertStringIncludes(text, "Card: Carl's Card");
  assertStringIncludes(text, "Name: Isabella");
  assertStringIncludes(text, "Email: isabella@example.com");
  assertStringIncludes(text, "Message: Please call me");
  assertStringIncludes(text, "https://tagex.app/dashboard/leads");
});

Deno.test("owner inquiry email omits empty optional fields", () => {
  const text = buildOwnerNotificationText(null, [["Name", "Isabella"], ["Phone", ""], ["Message", null]]);
  assertEquals(text.includes("Phone:"), false);
  assertEquals(text.includes("Message:"), false);
  assertStringIncludes(text, "Card: Card-Ex card");
});
