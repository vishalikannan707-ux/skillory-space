import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/require-admin";
import { getSocialMetricSnapshots } from "@/lib/analytics/repository";
import { getSampleSocialAnalytics } from "@/lib/analytics/sample-social-analytics";
import { SocialAnalyticsPanel } from "@/components/admin/social-analytics-panel";
import type { SocialPlatform } from "@/types/analytics";

export const instant = false;

type Props = {
  searchParams: Promise<{ platform?: string; preview?: string }>;
};

function getPlatform(value?: string): SocialPlatform {
  return value === "youtube" ? "youtube" : "instagram";
}

export default async function AdminAnalyticsPage({ searchParams }: Props) {
  await connection();
  const supabase = await requireAdmin();
  const params = await searchParams;
  const platform = getPlatform(params.platform);
  const [{ data: account }, liveSnapshots] = await Promise.all([
    supabase
      .from("social_accounts")
      .select("id,account_name,enabled")
      .eq("provider", platform)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    getSocialMetricSnapshots(platform),
  ]);
  const useSample = liveSnapshots.length === 0 && params.preview === "sample";
  const snapshots = useSample
    ? getSampleSocialAnalytics(platform)
    : liveSnapshots;

  return (
    <SocialAnalyticsPanel
      platform={platform}
      snapshots={snapshots}
      isSample={useSample}
      accountConnected={Boolean(account?.enabled)}
    />
  );
}
