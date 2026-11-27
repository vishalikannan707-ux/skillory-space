import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  SocialMetricSnapshot,
  SocialPlatform,
  SocialMetricSource,
} from "@/types/analytics";
import type { SocialMetricRecord } from "@/lib/analytics/providers";

export async function getSocialMetricSnapshots(
  platform: SocialPlatform,
): Promise<SocialMetricSnapshot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("social_metric_snapshots")
    .select("id,provider,snapshot_date,source,metrics")
    .eq("provider", platform)
    .order("snapshot_date", { ascending: true })
    .limit(90);

  if (error) {
    throw new Error("Could not load social analytics snapshots");
  }

  return (data ?? []).map((snapshot) => ({
    ...snapshot,
    metrics: (snapshot.metrics ?? {}) as Record<string, number>,
  })) as SocialMetricSnapshot[];
}

export async function persistSocialMetricSnapshots(
  socialAccountId: string,
  provider: SocialPlatform,
  source: SocialMetricSource,
  records: SocialMetricRecord[],
) {
  const rows = records.map((record) => {
    const snapshotDate = new Date(`${record.snapshotDate}T00:00:00Z`);
    if (
      Number.isNaN(snapshotDate.getTime()) ||
      snapshotDate.toISOString().slice(0, 10) !== record.snapshotDate ||
      Object.values(record.metrics).some(
        (value) => !Number.isFinite(value) || value < 0,
      )
    ) {
      throw new Error("Social analytics provider returned invalid metrics");
    }

    return {
      social_account_id: socialAccountId,
      provider,
      source,
      snapshot_date: record.snapshotDate,
      metrics: record.metrics,
    };
  });

  if (rows.length === 0) return 0;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("social_metric_snapshots")
    .upsert(rows, { onConflict: "social_account_id,snapshot_date" })
    .select("id");

  if (error) {
    throw new Error("Could not save social analytics snapshots");
  }
  return data?.length ?? 0;
}
