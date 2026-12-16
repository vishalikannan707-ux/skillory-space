import Link from "next/link";
import { Card } from "@/components/ui/card";
import type {
  SocialMetricSnapshot,
  SocialPlatform,
} from "@/types/analytics";

type Props = {
  platform: SocialPlatform;
  snapshots: SocialMetricSnapshot[];
  isSample: boolean;
  accountConnected: boolean;
};

const definitions: Record<
  SocialPlatform,
  { key: string; label: string; chartLabel: string; format?: "duration" }[]
> = {
  instagram: [
    { key: "followers", label: "Followers", chartLabel: "Audience" },
    { key: "reach", label: "Reach", chartLabel: "Reach" },
    { key: "profile_views", label: "Profile views", chartLabel: "Profile views" },
    { key: "content_interactions", label: "Interactions", chartLabel: "Interactions" },
    { key: "comments", label: "Comments", chartLabel: "Comments" },
    { key: "likes", label: "Likes", chartLabel: "Likes" },
    { key: "shares", label: "Shares", chartLabel: "Shares" },
    { key: "saves", label: "Saves", chartLabel: "Saves" },
  ],
  youtube: [
    { key: "subscribers", label: "Subscribers", chartLabel: "Audience" },
    { key: "views", label: "Views", chartLabel: "Views" },
    {
      key: "watch_time_minutes",
      label: "Watch time",
      chartLabel: "Watch time",
      format: "duration",
    },
    { key: "comments", label: "Comments", chartLabel: "Comments" },
    { key: "likes", label: "Likes", chartLabel: "Likes" },
    { key: "shares", label: "Shares", chartLabel: "Shares" },
  ],
};

function formatValue(value: number, duration = false) {
  if (duration) {
    const hours = Math.floor(value / 60);
    const minutes = value % 60;
    return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
  }
  return new Intl.NumberFormat("en").format(value);
}

export function SocialAnalyticsPanel({
  platform,
  snapshots,
  isSample,
  accountConnected,
}: Props) {
  const platformLabel = platform === "instagram" ? "Instagram" : "YouTube";
  const metrics = definitions[platform];
  const latest = snapshots.at(-1);
  const chartMetric = platform === "instagram" ? "reach" : "views";
  const chartValues = snapshots.map(
    (snapshot) => snapshot.metrics[chartMetric] ?? 0,
  );
  const maxChartValue = Math.max(...chartValues, 1);
  const sourceLabel = latest
    ? latest.source === "sample_preview"
      ? "Sample preview"
      : latest.source === "meta_graph_api"
      ? "Meta Graph API"
      : latest.source === "youtube_analytics_api"
        ? "YouTube Analytics API"
        : "YouTube Data API"
    : null;

  return (
    <section>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#B8F36B]">
            Social analytics
          </p>
          <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
            {platformLabel}
          </h1>
          <p className="mt-3 text-sm text-[#B8C4D9]">
            {accountConnected ? "Account enabled" : "No live account connection"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/analytics?platform=instagram"
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              platform === "instagram"
                ? "border-[#B8F36B] bg-[#397BFF] text-[#F4F7FC]"
                : "border-white/20 text-white/75"
            }`}
          >
            Instagram
          </Link>
          <Link
            href="/admin/analytics?platform=youtube"
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              platform === "youtube"
                ? "border-[#B8F36B] bg-[#397BFF] text-[#F4F7FC]"
                : "border-white/20 text-white/75"
            }`}
          >
            YouTube
          </Link>
        </div>
      </div>

      {isSample && (
        <div
          role="status"
          className="mt-7 rounded-xl border-2 border-dashed border-[#B8F36B]/45 bg-[#B8F36B]/[0.08] p-4 text-sm font-bold text-[#B8F36B]"
        >
          SAMPLE PREVIEW — illustrative values only; not connected to your {platformLabel} account.
        </div>
      )}

      {snapshots.length > 0 && !isSample && (
        <p className="mt-5 text-xs text-[#B8C4D9]">
          Live snapshot source: {sourceLabel}. Latest snapshot{" "}
          {latest?.snapshot_date}.
        </p>
      )}

      {!accountConnected && !isSample && snapshots.length === 0 && (
        <Card className="mt-8 border-dashed p-7">
          <h2 className="font-bold text-[#F4F7FC]">Live analytics are not connected</h2>
          <p className="mt-2 text-sm leading-7 text-[#B8C4D9]">
            Connect an eligible account and configure official API permissions after deployment.
            No sample values are being shown as live analytics.
          </p>
          <Link
            href={`/admin/analytics?platform=${platform}&preview=sample`}
            className="mt-5 inline-flex h-10 items-center rounded-full border border-[#397BFF] px-4 text-sm font-bold text-[#B8F36B]"
          >
            Show labeled sample preview
          </Link>
        </Card>
      )}

      {snapshots.length > 0 || isSample ? (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <Card key={metric.key} className="p-5">
                <p className="text-xs font-semibold text-[#B8C4D9]">{metric.label}</p>
                <p className="mt-3 text-2xl font-bold text-[#B8F36B]">
                  {latest?.metrics[metric.key] === undefined
                    ? "—"
                    : formatValue(
                        latest.metrics[metric.key],
                        metric.format === "duration",
                      )}
                </p>
                {isSample && (
                  <p className="mt-2 font-mono text-[0.6rem] uppercase tracking-wider text-[#B8F36B]">
                    Sample
                  </p>
                )}
              </Card>
            ))}
          </div>

          <Card className="mt-7 p-6">
            <h2 className="text-lg font-bold text-[#B8F36B]">
              {metrics.find((metric) => metric.key === chartMetric)?.chartLabel} snapshot trend
            </h2>
            <div className="mt-6 flex h-48 items-end gap-2 sm:gap-3">
              {snapshots.map((snapshot) => {
                const value = snapshot.metrics[chartMetric] ?? 0;
                const height = Math.max((value / maxChartValue) * 100, 4);
                return (
                  <div
                    key={snapshot.id}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                    title={`${snapshot.snapshot_date}: ${formatValue(value)}`}
                  >
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-md ${
                          isSample ? "bg-[#B8F36B]/80" : "bg-[#397BFF]/75"
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[0.55rem] text-[#B8C4D9]">
                      {snapshot.snapshot_date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
            {isSample && (
              <p className="mt-4 text-xs text-[#B8F36B]">
                Illustrative values for layout preview only.
              </p>
            )}
          </Card>
        </>
      ) : null}
    </section>
  );
}
