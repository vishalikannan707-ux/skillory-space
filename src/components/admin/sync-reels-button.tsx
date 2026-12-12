"use client";

import { useState } from "react";

interface SyncReelsButtonProps {
  socialAccountId: string;
}

export function SyncReelsButton({ socialAccountId }: SyncReelsButtonProps) {
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSync = async (): Promise<void> => {
    setSyncing(true);
    setMessage(null);
    try {
      const response = await fetch("/api/social/instagram/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ social_account_id: socialAccountId }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setMessage({
          type: "success",
          text: `Synced ${data.records_written ?? 0} Reel(s).`,
        });
      } else {
        setMessage({
          type: "error",
          text: (data as { error?: string }).error || "Sync failed.",
        });
      }
    } catch {
      setMessage({ type: "error", text: "Sync failed. Please try again." });
    } finally {
      setSyncing(false);
    }
  };

  const base = "h-11 shrink-0 rounded-xl border px-5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-4";
  const buttonClasses = syncing
    ? `${base} border-[#397BFF]/40 bg-[#397BFF]/50 text-[#F4F7FC]/70 opacity-70 cursor-not-allowed focus-visible:outline-none`
    : `${base} border-[#397BFF] bg-[#397BFF] text-white hover:bg-[#5790FF] focus-visible:outline-[#B8F36B]`;

  const messageClasses =
    message?.type === "success"
      ? "mt-3 rounded-xl border border-[#B8F36B]/30 bg-[#B8F36B]/10 p-3 text-sm text-[#B8F36B]"
      : "mt-3 rounded-xl border border-[#397BFF]/30 bg-[#397BFF]/10 p-3 text-sm text-[#F4F7FC]";

  return (
    <div>
      <button type="button" disabled={syncing} onClick={handleSync} className={buttonClasses}>
        {syncing ? "Syncing..." : "Sync Reels"}
      </button>
      {message && <p className={messageClasses}>{message.text}</p>}
    </div>
  );
}
