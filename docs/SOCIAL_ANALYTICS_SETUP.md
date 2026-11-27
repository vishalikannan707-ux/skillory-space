# Social analytics integration

The admin analytics view defaults to real stored snapshots only. If none exist, it shows a disconnected state. The optional preview uses synthetic sample values and displays a prominent `SAMPLE PREVIEW` label; sample values are never inserted into analytics tables.

## Instagram

After deployment, connect an eligible Instagram professional account through the approved Meta OAuth flow and request the required Insights permissions. Store tokens in a protected server-side secret store; do not put access tokens in `social_accounts` or browser code.

Use the Meta Graph API insights endpoints supported for the account and API version. Normalize only metrics permitted for the account into `social_metric_snapshots` with source `meta_graph_api`.

## YouTube

The YouTube Data API can provide public channel/video statistics such as views, likes, and comments. Creator-owned watch-time and other analytics require YouTube Analytics API OAuth scopes and account authorization. Store those snapshots with source `youtube_analytics_api`; public Data API snapshots use `youtube_data_api`.

Do not present cumulative counts as daily counts. The current chart is explicitly a snapshot trend.

## Snapshot contract

Implement `SocialAnalyticsProvider` for each authorized API adapter. Normalize daily records into `SocialMetricRecord`, validate them, then persist through `persistSocialMetricSnapshots`. `social_sync_runs` should record each sync result when scheduled sync is added.

Apply `supabase/migrations/202611260003_create_social_analytics.sql` before using the live dashboard. OAuth and live API sync are intentionally not configured in this foundation.
