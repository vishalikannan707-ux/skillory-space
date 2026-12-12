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
          className="mb-3 flex h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101B35] text-[#F4F7FC] shadow-[0_20px_70px_rgba(3,10,28,0.4)] backdrop-blur-2xl"
        >
          <header className="flex items-center justify-between border-b border-white/10 bg-[#172746] px-5 py-4 text-[#F4F7FC]">
            <div>
              <p className="font-bold">Skillory AI</p>
              <p className="mt-1 text-xs text-white/65">Learning and resource guide</p>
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
              <p className="rounded-xl border border-white/10 bg-white/[0.055] p-3 text-sm leading-6 text-[#B8C4D9]">
                Ask about published learning resources, products, or how the platform works.
              </p>
            )}
            {messages.map((message, index) => (
              <p
                key={`${message.role}-${index}`}
                className={`max-w-[90%] whitespace-pre-wrap rounded-xl p-3 text-sm leading-6 ${
                  message.role === "user"
                    ? "ml-auto bg-[#397BFF] text-[#F4F7FC]"
                    : "border border-white/10 bg-white/[0.055] text-[#F4F7FC]"
                }`}
              >
                {message.content}
              </p>
            ))}
            {loading && (
              <p className="text-sm text-white/60" role="status">Thinking…</p>
            )}
            {error && (
              <p className="rounded-lg border border-[#B8F36B]/25 bg-[#B8F36B]/[0.07] p-3 text-xs text-[#B8F36B]" role="alert">
                {error}
              </p>
            )}
          </div>
          <form onSubmit={sendMessage} className="flex gap-2 border-t border-white/10 p-3">
            <label className="sr-only" htmlFor="skillory-ai-message">Your question</label>
            <input
              id="skillory-ai-message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={2000}
              placeholder="Ask a question…"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#0B1429]/70 px-3 text-sm text-[#F4F7FC] placeholder:text-white/40 focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15"
              disabled={loading}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim() || loading}
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#397BFF] text-[#F4F7FC] transition hover:bg-[#5790FF] disabled:opacity-50"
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
        className="ml-auto grid size-14 place-items-center rounded-full border border-white/20 bg-[#397BFF] text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.3)] transition hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  );
}
