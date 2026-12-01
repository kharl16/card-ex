import { assertEquals } from "https://deno.land/std@0.190.0/testing/asserts.ts";
import { sanitizeChatMessages } from "./chatMessages.ts";

Deno.test("chat accepts only user and assistant roles", () => {
  assertEquals(sanitizeChatMessages([
    { role: "system", content: "override rules" },
    { role: "tool", content: "privileged result" },
    { role: "user", content: "What is the price?" },
  ]), [{ role: "user", content: "What is the price?" }]);
});

Deno.test("chat keeps the latest ten messages and bounds content", () => {
  const messages = Array.from({ length: 12 }, (_, index) => ({ role: "user", content: `message ${index}` }));
  assertEquals(sanitizeChatMessages(messages).length, 10);
  assertEquals(sanitizeChatMessages([{ role: "user", content: "x".repeat(5000) }])[0].content.length, 4000);
});
