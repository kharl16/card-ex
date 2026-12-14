import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Loader2, Bot, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CloseButton3D } from "@/components/ui/close-button-3d";
import ReactMarkdown from "react-markdown";
import { chatTriggerLabel, resolveChatbotName } from "@/lib/chatbotName";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/card-ai-chat`;

interface AIChatWidgetProps {
  cardId: string;
  cardOwnerName: string;
  /** Owner-chosen name for the assistant; falls back to the first name. */
  chatbotName?: string | null;
  accentColor?: string;
}

async function streamChat({
  messages,
  cardId,
  onDelta,
  onDone,
  onError,
  signal,
}: {
  messages: Msg[];
  cardId: string;
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
  signal?: AbortSignal;
}) {
  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ messages, cardId }),
    signal,
  });

  if (!resp.ok) {
    const body = await resp.json().catch(() => ({ error: "Unknown error" }));
    onError(body.error || "Something went wrong");
    return;
  }

  if (!resp.body) {
    onError("No response stream");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let textBuffer = "";
  let streamDone = false;

  while (!streamDone) {
    const { done, value } = await reader.read();
    if (done) break;
    textBuffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
      let line = textBuffer.slice(0, newlineIndex);
      textBuffer = textBuffer.slice(newlineIndex + 1);

      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;

      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") {
        streamDone = true;
        break;
      }

      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        textBuffer = line + "\n" + textBuffer;
        break;
      }
    }
  }

  // Flush remaining
  if (textBuffer.trim()) {
    for (let raw of textBuffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":") || raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      if (jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        /* ignore */
      }
    }
  }

  onDone();
}

export default function AIChatWidget({ cardId, cardOwnerName, chatbotName, accentColor = "#D4AF37" }: AIChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const displayName = resolveChatbotName(chatbotName, cardOwnerName);
  const assistantName = displayName || "me";
  const triggerLabel = chatTriggerLabel(displayName);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [open]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    setInput("");
    setError(null);
    const userMsg: Msg = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    let assistantSoFar = "";
    const controller = new AbortController();
    abortRef.current = controller;

    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      await streamChat({
        messages: [...messages, userMsg],
        cardId,
        onDelta: upsertAssistant,
        onDone: () => setIsLoading(false),
        onError: (err) => {
          setError(err);
          setIsLoading(false);
        },
        signal: controller.signal,
      });
    } catch (e: any) {
      if (e.name !== "AbortError") {
        setError("Failed to connect. Please try again.");
        setIsLoading(false);
      }
    }
  }, [input, isLoading, messages, cardId]);

  const suggestedQuestions = [
    `What does ${assistantName} do?`,
    "What services are offered?",
    "How can I get in touch?",
  ];

  return (
    <>
      {/* Floating trigger button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="auth-obsidian ask-pill-glow glass-shimmer !fixed bottom-[calc(7rem+env(safe-area-inset-bottom))] right-[max(1.5rem,env(safe-area-inset-right))] z-50 flex min-h-11 max-w-[calc(100vw-3rem)] items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 active:scale-95 sm:bottom-[calc(6rem+env(safe-area-inset-bottom))] sm:right-[max(1rem,env(safe-area-inset-right),calc((100vw-42rem)/2+1rem))] sm:min-h-14 sm:gap-2.5 sm:px-5 sm:py-2 sm:max-w-[calc(100vw-2rem)]"
          aria-label={`${triggerLabel} — open AI assistant`}
          title={triggerLabel}
        >
          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center sm:h-7 sm:w-7" aria-hidden="true">
            <Bot className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
            <Sparkles className="absolute -right-1 -top-1 h-3 w-3 fill-current sm:-right-1.5 sm:-top-1.5 sm:h-3.5 sm:w-3.5" strokeWidth={1.5} />
          </span>
          <span className="min-w-0 whitespace-normal break-words text-left text-xs font-semibold leading-tight tracking-wide sm:text-sm" data-chat-trigger-label>
            {triggerLabel}
          </span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
         <div data-chat-panel className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 flex w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-gold/70 shadow-gold animate-in slide-in-from-bottom-4 fade-in duration-300 sm:right-[max(1rem,env(safe-area-inset-right),calc((100vw-42rem)/2+1rem))]"
          style={{
            height: "min(480px, calc(100vh - 140px))",
            maxHeight: "calc(100dvh - 140px - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
          }}
        >
          {/* Header: obsidian glass like the Ask pill, so the champagne name matches it */}
          <div
            className="flex items-center justify-between gap-2 border-b border-gold/40 px-4 py-3"
            style={{
              background: "var(--auth-glass-highlight), var(--auth-glass-surface)",
              backdropFilter: "blur(var(--glass-blur))",
            }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/35"
                style={{ backgroundColor: `${accentColor}20` }}
              >
                <Bot className="h-4 w-4" style={{ color: accentColor }} />
              </div>
              <div className="min-w-0">
                <p
                  className="break-words text-base font-semibold text-[hsl(var(--auth-champagne))]"
                  data-chat-header-name
                >
                  {assistantName}&apos;s Assistant
                </p>
                <p className="text-[10px] text-muted-foreground">Ask me anything</p>
              </div>
            </div>
            <CloseButton3D
              onClick={() => setOpen(false)}
              label="Close chat"
              className="p-1.5 -m-1.5 sm:p-0 sm:m-0"
            />
          </div>

          {/* Messages area */}
          <div ref={scrollRef} data-chat-messages className="flex-1 overflow-y-auto bg-background p-3 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center py-6 text-center">
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${accentColor}20` }}
                >
                  <Bot className="h-6 w-6" style={{ color: accentColor }} />
                </div>
                <p className="text-sm font-medium text-foreground mb-1">
                  Hi! I&apos;m {assistantName}&apos;s AI assistant
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  Ask me about services, products, or contact info
                </p>
                <div className="flex flex-col gap-2 w-full">
                  {suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => {
                        setInput(q);
                        setTimeout(() => {
                          const form = document.getElementById("ai-chat-form");
                          form?.dispatchEvent(new Event("submit", { bubbles: true }));
                        }, 50);
                      }}
                      className="min-h-11 text-left text-xs px-3 py-2 rounded-xl border border-border/50 bg-muted/30 hover:bg-muted/60 transition-colors text-foreground"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={cn("flex gap-2", msg.role === "user" ? "justify-end" : "justify-start")}>
                {msg.role === "assistant" && (
                  <div
                    className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${accentColor}20` }}
                  >
                    <Bot className="h-3 w-3" style={{ color: accentColor }} />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3 py-2 text-sm",
                    msg.role === "user"
                      ? "rounded-br-md text-white"
                      : "rounded-bl-md bg-muted/50 text-foreground"
                  )}
                  style={msg.role === "user" ? { backgroundColor: accentColor } : undefined}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_li]:my-0">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted">
                    <User className="h-3 w-3 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex gap-2">
                <div
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${accentColor}20` }}
                >
                  <Bot className="h-3 w-3" style={{ color: accentColor }} />
                </div>
                <div className="rounded-2xl rounded-bl-md bg-muted/50 px-3 py-2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs text-destructive text-center py-1">{error}</p>
            )}
          </div>

          {/* Input */}
          <form
            id="ai-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-2 border-t border-border/50 bg-background px-3 py-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              className="min-h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              disabled={isLoading}
              maxLength={500}
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || isLoading}
              className="h-11 w-11 rounded-full shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              <Send className="h-3.5 w-3.5 text-white" />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
