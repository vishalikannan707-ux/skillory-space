# Launch and verification checklist

## Local checks

1. Install dependencies with `npm ci`.
2. Run `npm run lint`.
3. Run `npx tsc --noEmit`.
4. Run `npm run build`.
5. Start the production build using `npm run start`.
6. In another terminal, run `npm run test:smoke`.

The smoke check tests public route availability, protected-route redirects (including streamed redirects), missing newsletter consent, unsigned social webhook behavior, and guarded AI/payment endpoints. It never submits a valid newsletter registration or starts a payment.

## Supabase setup

- Connect the existing owner-controlled Supabase project using local/server environment variables; never share credentials in chat.
- Inspect the live migration history/schema first and apply only pending migrations; do not blindly rerun SQL Editor-applied migrations.
- Apply migrations in filename order:
  - `202611250001_create_profiles_roles.sql`
  - `202611250002_create_store.sql`
  - `202611250003_create_private_product_storage.sql`
  - `202611250004_create_orders_payments_entitlements.sql`
  - `202611250005_create_leads_newsletter_email.sql`
  - `202611260001_create_social_automation.sql`
  - `202611260002_create_ai_assistant.sql`
  - `202611260003_create_social_analytics.sql`
- Apply `202611290001_require_confirmed_admin.sql` to prevent granting admin to an unconfirmed account.
- Configure authentication URLs and test email confirmation and password reset.
- Verify registration confirmation, login, logout, reset-link completion, and new-password login in local and production environments before launch.
- Bootstrap an administrator only through the documented trusted SQL step.
- Check storage buckets are private and verify RLS policies.
- Publish initial products and categories before expecting the live store to contain products.

## Provider setup and live tests

- Configure Razorpay test credentials, signed webhook, duplicate delivery, amount mismatch, failure, and refund tests.
- Verify the Resend sender domain; test welcome email, event recording, unsubscribe, and re-subscribe.
- Complete Meta account eligibility, permissions, webhook subscription, and app review.
- Complete YouTube Data API setup and OAuth authorization for channel analytics scopes.
- Configure OpenAI model/API key, review privacy disclosure, and test rate limits and refusal boundaries.
- Confirm sample analytics are never represented as live account data.

## Before production

- Replace draft policy content with legally reviewed terms, privacy, and refund details.
- Add final contact/business details and the approved logo; verify responsive, keyboard, reduced-motion, and screen-reader behavior.
- Configure production environment variables in the hosting provider; never commit secrets.
- Configure production callback URLs, webhook endpoints, domains, email sender, storage, and backups.
- Run end-to-end testing against provider test environments before enabling live checkout.
- Review logs, error alerts, rate limits, database backup/recovery, and restore procedure.
- Deploy only after all blocking provider/account requirements are complete.

AI and social integrations are optional for an initial public website. Keep them disabled until their provider accounts, permissions, privacy disclosures, and live tests are ready. Payment and email setup are required before enabling paid checkout and email delivery.
