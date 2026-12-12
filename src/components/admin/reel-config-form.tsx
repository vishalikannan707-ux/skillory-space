"use client";

import { useState } from "react";

type ReelConfigFormProps = {
  reelId: string;
  initial: {
    keyword: string | null;
    resource_url: string | null;
    public_reply_template: string | null;
    private_reply_template: string | null;
    enabled: boolean;
    configuration_status: string;
  };
};

export function ReelConfigForm({ reelId, initial }: ReelConfigFormProps) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isConfigured =
    Boolean(initial.keyword && initial.keyword.trim().length > 0) &&
    Boolean(initial.resource_url || initial.public_reply_template || initial.private_reply_template);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const formData = new FormData(event.currentTarget);
    const body = {
      reelId,
      keyword: formData.get("keyword") || undefined,
      resourceUrl: formData.get("resourceUrl") || undefined,
      publicReplyTemplate: formData.get("publicReplyTemplate") || undefined,
      privateReplyTemplate: formData.get("privateReplyTemplate") || undefined,
      enabled: formData.get("enabled") === "on",
    };

    try {
      const response = await fetch("/api/social/instagram/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setMessage({ type: "success", text: "Reel configuration saved." });
      } else {
        setMessage({ type: "error", text: (data as { error?: string }).error || "Failed to save configuration." });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to save configuration. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const messageClasses =
    message?.type === "success"
      ? "mt-3 rounded-xl border border-[#B8F36B]/30 bg-[#B8F36B]/10 p-3 text-sm text-[#B8F36B]"
      : "mt-3 rounded-xl border border-[#397BFF]/30 bg-[#397BFF]/10 p-3 text-sm text-[#F4F7FC]";

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-5 md:grid-cols-2">
      <input type="hidden" name="reelId" value={reelId} />
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Keyword for this Reel</span>
        <input
          name="keyword"
          defaultValue={initial.keyword ?? ""}
          className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm text-white placeholder:text-white/30"
          placeholder="Enter keyword to match"
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Resource URL for this Reel</span>
        <input
          name="resourceUrl"
          type="url"
          defaultValue={initial.resource_url ?? ""}
          className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm text-white placeholder:text-white/30"
          placeholder="https://"
        />
      </label>
      <fieldset className="rounded-xl border border-dashed border-white/15 p-4 md:col-span-2">
        <legend className="px-2 text-sm font-semibold text-[#F4F7FC]">Resource upload for this Reel</legend>
        <input type="file" aria-label="Upload a resource for this Reel" className="block w-full text-sm text-white/45 file:mr-4 file:rounded-lg file:border-0 file:bg-[#397BFF]/20 file:px-4 file:py-2 file:font-semibold file:text-[#AFC8FF]" />
        <p className="mt-2 text-xs text-[#B8C4D9]">Upload is unavailable in this UI-only stage.</p>
      </fieldset>
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Public comment reply</span>
        <textarea
          name="publicReplyTemplate"
          defaultValue={initial.public_reply_template ?? ""}
          rows={3}
          className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white placeholder:text-white/30"
          placeholder="A public reply for this Reel"
        />
      </label>
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Private reply</span>
        <textarea
          name="privateReplyTemplate"
          defaultValue={initial.private_reply_template ?? ""}
          rows={3}
          className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white placeholder:text-white/30"
          placeholder="A private reply for this Reel"
        />
        <span className="mt-2 block text-xs text-[#B8C4D9]">Private reply availability and permissions have not been verified.</span>
      </label>
      <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4 md:col-span-2">
        <input
          name="enabled"
          type="checkbox"
          className="size-4 accent-[#B8F36B]"
          defaultChecked={initial.enabled}
        />
        <span>
          <span className="block text-sm font-semibold text-[#F4F7FC]">Enable automation for this Reel</span>
          <span className="mt-1 block text-xs text-[#B8C4D9]">
            {isConfigured ? "Automation can be enabled once configuration is saved." : "Complete keyword, resource, and reply settings before enabling automation."}
          </span>
        </span>
      </label>
      <button
        type="submit"
        disabled={submitting || !isConfigured}
        className={`h-11 rounded-xl border px-5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-4 md:col-span-2 md:justify-self-start ${submitting || !isConfigured ? "border-[#397BFF]/30 bg-[#397BFF]/35 text-white/55 cursor-not-allowed opacity-70" : "border-[#397BFF] bg-[#397BFF] text-white hover:bg-[#5790FF] focus-visible:outline-[#B8F36B]"}`}
      >
        {submitting ? "Saving..." : "Save Reel configuration"}
      </button>
      {message && <p className={messageClasses}>{message.text}</p>}
    </form>
  );
}
