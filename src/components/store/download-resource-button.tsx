"use client";

import { useState } from "react";

type Props = {
  fileId: string;
  fileName: string;
};

export function DownloadResourceButton({ fileId, fileName }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/downloads/${encodeURIComponent(fileId)}`, {
        method: "POST",
      });
      const result = (await response.json()) as {
        signedUrl?: string;
        error?: string;
      };
      if (!response.ok || !result.signedUrl) {
        throw new Error(result.error ?? "Could not start download");
      }

      window.location.assign(result.signedUrl);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start download");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={download}
        disabled={loading}
        className="min-h-11 rounded-xl border border-[#397BFF] bg-[#397BFF] px-4 py-2 text-sm font-bold text-[#F4F7FC] shadow-[0_8px_22px_rgba(57,123,255,0.2)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] disabled:pointer-events-none disabled:opacity-60"
      >
        {loading ? "Preparing download..." : `Download ${fileName}`}
      </button>
      {error && <p role="alert" className="mt-2 text-sm leading-6 text-[#B8F36B]">{error}</p>}
    </div>
  );
}
