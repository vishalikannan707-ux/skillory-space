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
        className="rounded-full border border-burgundy px-4 py-2 text-sm font-bold text-burgundy disabled:opacity-60"
      >
        {loading ? "Preparing download..." : `Download ${fileName}`}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-burgundy">{error}</p>}
    </div>
  );
}
