# Social automation setup

Social integrations are not active until platform accounts, permissions, credentials, and webhook subscriptions are configured. Instagram keyword matches receive private replies; YouTube comment matches remain in the manual-review queue.

## Instagram / Meta

1. Use an eligible Instagram professional account and Meta app.
2. Complete required Meta permissions and app review.
3. Configure the Meta webhook callback at:

   ```text
   https://your-domain/api/social/meta/webhook
   ```

4. Configure these as server-only environment variables:

   ```text
   META_APP_SECRET=
   META_GRAPH_API_VERSION=
   INSTAGRAM_ACCOUNT_ID=
   INSTAGRAM_ACCESS_TOKEN=
   INSTAGRAM_WEBHOOK_VERIFY_TOKEN=
   ```

   `META_GRAPH_API_VERSION` must be a Graph API version supported by your Meta app; do not omit it or place tokens in a `NEXT_PUBLIC_` variable.

5. For Unified Login, use a Business Integration System User access token with the required `instagram_basic`, `instagram_manage_comments`, and `instagram_manage_messages` permissions. Obtain the necessary access level and app review for your use case.
6. Subscribe the app/account to the `comments` webhook field and configure the callback at `https://your-domain/api/social/meta/webhook`.
7. Apply `supabase/migrations/202611260001_create_social_automation.sql` and configure active Instagram keyword rules with a reply template/resource URL in the admin social screen.

The webhook validates `X-Hub-Signature-256` against the raw request body, deduplicates comment IDs, and sends one private reply for each new comment that matches an active Instagram rule. Replies use the comment ID and are subject to Meta's private-reply restrictions: one message per comment, within seven days; Live comments are only eligible during the broadcast. Meta enforces eligibility and may reject an ineligible request. Send outcomes are recorded as `replied` or `failed`; credentials and provider error bodies are never logged or returned.

## YouTube

1. Create a Google Cloud project and enable YouTube Data API v3.
2. Set `YOUTUBE_API_KEY` in `.env.local` (never in client code).
3. An administrator can import public comments by video ID from the admin social page.
4. Matched comments enter the review queue. YouTube replies are not published.

Respect API quotas, account permissions, moderation requirements, and platform policies. Review and approve wording before any future reply-publishing capability is implemented.
