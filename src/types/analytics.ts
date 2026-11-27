export type SocialPlatform = "instagram" | "youtube";
export type SocialMetricSource =
  | "meta_graph_api"
  | "youtube_analytics_api"
  | "youtube_data_api";

export type SocialMetricSnapshot = {
  id: string;
  provider: SocialPlatform;
  snapshot_date: string;
  source: SocialMetricSource | "sample_preview";
  metrics: Record<string, number>;
};

export type SocialAnalyticsData = {
  platform: SocialPlatform;
  snapshots: SocialMetricSnapshot[];
  isSample: boolean;
};
