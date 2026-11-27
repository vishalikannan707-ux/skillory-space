import type { SocialMetricSource, SocialPlatform } from "@/types/analytics";

export type SocialMetricRecord = {
  snapshotDate: string;
  metrics: Record<string, number>;
};

export interface SocialAnalyticsProvider {
  readonly platform: SocialPlatform;
  readonly source: SocialMetricSource;
  fetchDailyMetrics(
    accountId: string,
    startDate: string,
    endDate: string,
  ): Promise<SocialMetricRecord[]>;
}

export class UnconfiguredSocialAnalyticsProvider
  implements SocialAnalyticsProvider
{
  constructor(
    readonly platform: SocialPlatform,
    readonly source: SocialMetricSource,
  ) {}

  async fetchDailyMetrics(): Promise<SocialMetricRecord[]> {
    throw new Error(
      `${this.platform} analytics provider is not configured for live data`,
    );
  }
}
