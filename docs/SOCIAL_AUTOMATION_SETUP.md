# Social automation setup

Social integrations are not active until platform accounts, permissions, credentials, and webhook subscriptions are configured. The current implementation records matched comments for human review and does not publish replies.

## Instagram / Meta

1. Use an eligible Instagram professional account and Meta app.
2. Complete required Meta permissions and app review.
3. Configure the Meta webhook callback at:

   ```text
   https://your-domain/api/social/meta/webhook
   ```

4. Configure the webhook verify token and app secret as server-only environment variables:

   ```text
   META_APP_SECRET=
   META_WEBHOOK_VERIFY_TOKEN=
   ```

5. Subscribe only to supported comment events for the approved API version.
6. Apply `supabase/migrations/202611260001_create_social_automation.sql`.
7. Configure active keyword rules in the admin social screen.

The webhook validates `X-Hub-Signature-256`, deduplicates provider event IDs, matches configured keywords, and queues drafts for human review. It does not publish replies or send private messages.

## YouTube

1. Create a Google Cloud project and enable YouTube Data API v3.
2. Set `YOUTUBE_API_KEY` in `.env.local` (never in client code).
3. An administrator can import public comments by video ID from the admin social page.
4. Matched comments enter the review queue. Replies are not published.

Respect API quotas, account permissions, moderation requirements, and platform policies. Review and approve wording before any future reply-publishing capability is implemented.
