"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useState, type FormEvent } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || loading) return;

    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-8) }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Assistant is unavailable");
      }
      setMessages([
        ...nextMessages,
        { role: "assistant", content: result.answer },
      ]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Assistant is unavailable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <section
          aria-label="Skillory AI chat"
          className="mb-3 flex h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-burgundy/15 bg-ivory shadow-[0_20px_70px_rgba(43,27,34,0.2)]"
        >
          <header className="flex items-center justify-between bg-oxblood px-5 py-4 text-ivory">
            <div>
              <p className="font-bold">Skillory AI</p>
              <p className="mt-1 text-xs text-cream/75">Learning and resource guide</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="grid size-9 place-items-center rounded-full hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </header>
          <div
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto p-4"
          >
            {messages.length === 0 && (
              <p className="rounded-xl bg-cream p-3 text-sm leading-6 text-muted">
                Ask about published learning resources, products, or how the platform works.
              </p>
            )}
            {messages.map((message, index) => (
              <p
                key={`${message.role}-${index}`}
                className={`max-w-[90%] whitespace-pre-wrap rounded-xl p-3 text-sm leading-6 ${
                  message.role === "user"
                    ? "ml-auto bg-burgundy text-ivory"
                    : "bg-cream text-ink"
                }`}
              >
                {message.content}
              </p>
            ))}
            {loading && (
              <p className="text-sm text-muted" role="status">Thinking…</p>
            )}
            {error && (
              <p className="rounded-lg border border-burgundy/20 p-3 text-xs text-burgundy" role="alert">
                {error}
              </p>
            )}
          </div>
          <form onSubmit={sendMessage} className="flex gap-2 border-t border-burgundy/10 p-3">
            <label className="sr-only" htmlFor="skillory-ai-message">Your question</label>
            <input
              id="skillory-ai-message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={2000}
              placeholder="Ask a question…"
              className="min-w-0 flex-1 rounded-xl border border-burgundy/15 bg-white px-3 text-sm"
              disabled={loading}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim() || loading}
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-burgundy text-ivory disabled:opacity-50"
            >
              <Send size={17} />
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close Skillory AI" : "Open Skillory AI"}
        className="ml-auto grid size-14 place-items-center rounded-full bg-burgundy text-ivory shadow-lg hover:bg-oxblood"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  );
}
