export function sanitizeChatMessages(input: unknown): { role: "user" | "assistant"; content: string }[] {
  return (Array.isArray(input) ? input : [])
    .filter((message: any) => (message?.role === "user" || message?.role === "assistant") && typeof message?.content === "string")
    .slice(-10)
    .map((message: any) => ({ role: message.role, content: message.content.slice(0, 4000) }));
}
