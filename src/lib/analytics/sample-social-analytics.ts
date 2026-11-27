import type {
  SocialMetricSnapshot,
  SocialPlatform,
} from "@/types/analytics";

const dates = [
  "2026-11-18",
  "2026-11-19",
  "2026-11-20",
  "2026-11-21",
  "2026-11-22",
  "2026-11-23",
  "2026-11-24",
];

const previewMetrics: Record<SocialPlatform, Record<string, number>[]> = {
  instagram: [
    { followers: 1200, reach: 3200, profile_views: 440, content_interactions: 148, comments: 19, likes: 101, shares: 12, saves: 16 },
    { followers: 1208, reach: 3480, profile_views: 462, content_interactions: 161, comments: 20, likes: 110, shares: 13, saves: 18 },
    { followers: 1213, reach: 3010, profile_views: 421, content_interactions: 139, comments: 17, likes: 94, shares: 11, saves: 17 },
    { followers: 1221, reach: 3900, profile_views: 515, content_interactions: 183, comments: 25, likes: 126, shares: 14, saves: 18 },
    { followers: 1228, reach: 4200, profile_views: 544, content_interactions: 197, comments: 26, likes: 137, shares: 15, saves: 19 },
    { followers: 1235, reach: 3760, profile_views: 493, content_interactions: 172, comments: 22, likes: 119, shares: 13, saves: 18 },
    { followers: 1242, reach: 4560, profile_views: 588, content_interactions: 216, comments: 30, likes: 150, shares: 16, saves: 20 },
  ],
  youtube: [
    { subscribers: 840, views: 5600, watch_time_minutes: 740, comments: 28, likes: 210, shares: 21 },
    { subscribers: 846, views: 6100, watch_time_minutes: 810, comments: 31, likes: 228, shares: 24 },
    { subscribers: 852, views: 5300, watch_time_minutes: 695, comments: 25, likes: 195, shares: 18 },
    { subscribers: 861, views: 7200, watch_time_minutes: 960, comments: 39, likes: 281, shares: 31 },
    { subscribers: 868, views: 7850, watch_time_minutes: 1030, comments: 43, likes: 310, shares: 34 },
    { subscribers: 877, views: 6900, watch_time_minutes: 915, comments: 36, likes: 267, shares: 28 },
    { subscribers: 885, views: 8300, watch_time_minutes: 1120, comments: 48, likes: 344, shares: 38 },
  ],
};

export function getSampleSocialAnalytics(
  platform: SocialPlatform,
): SocialMetricSnapshot[] {
  return previewMetrics[platform].map((metrics, index) => ({
    id: `sample-${platform}-${dates[index]}`,
    provider: platform,
    snapshot_date: dates[index],
    source: "sample_preview",
    metrics,
  }));
}
