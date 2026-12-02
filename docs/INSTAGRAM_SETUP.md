# Instagram setup

This document covers the complete Instagram Business Login integration for Skillory Space, including OAuth connection, credential storage, Reel sync, per-Reel automation configuration, comment handling, and deployment. It references only environment variable names and paths — no actual secrets or credentials.

## 1. Required environment variables

All variables below are server-only. Never prefix them with `NEXT_PUBLIC_` and never commit real values to version control. Copy `.env.example` to `.env.local` and fill in your own values.

| Variable | Purpose | Example |
|---|---|---|
| `META_APP_ID` | Meta App ID used for Instagram Login authorization URL | `123456789012345` |
| `META_APP_SECRET` | Meta App Secret used for token exchange and webhook signature verification | server-only secret |
| `META_GRAPH_API_VERSION` | Graph API version, must match `vMAJOR.MINOR` format | `v22.0` |
| `INSTAGRAM_OAUTH_REDIRECT_URI` | Exact callback URI registered in the Meta app. Must be `https` unless `localhost`. | `https://your-domain/api/social/instagram/callback` |
| `INSTAGRAM_WEBHOOK_VERIFY_TOKEN` | Token used for Meta webhook challenge verification | server-only secret |
| `INSTAGRAM_TOKEN_ENCRYPTION_ACTIVE_VERSION` | Active encryption key version for stored tokens | `v1` |
| `INSTAGRAM_TOKEN_ENCRYPTION_KEY_V1` | Base64-encoded random 32-byte AES-256 key for token encryption | base64 string |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://your-project.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key for admin API routes | server-only secret |
| `NEXT_PUBLIC_APP_URL` | Application origin used for OAuth redirects | `https://your-domain` |

See `.env.example` for the full template and placeholder values.

## 2. Meta app configuration

### 2.1 Create a Meta app
1. Go to the Meta for Developers dashboard and create a new app.
2. Select the **Business** app type.
3. Add the **Instagram Login** product to your app.
4. Add the **Instagram Basic Display** or **Instagram Graph API** product as required by your use case.

### 2.2 Configure Instagram Login
1. In the Instagram Login settings, set the **Valid OAuth Redirect URIs** to exactly:
   - `https://your-domain/api/social/instagram/callback` (production)
   - `http://localhost:3000/api/social/instagram/callback` (local development)
2. The callback path is fixed at `/api/social/instagram/callback` — do not change it without updating `src/lib/instagram/oauth.ts` and `src/app/api/social/instagram/callback/route.ts`.
3. Requested scopes: `instagram_business_basic`, `instagram_business_manage_comments`, `instagram_business_manage_messages`.

### 2.3 App review and permissions
Instagram Business Login requires app review for the following permissions:
- `instagram_business_basic`
- `instagram_business_manage_comments`
- `instagram_business_manage_messages`

Until your app is reviewed and approved, only admin/developer roles on the Meta app can connect accounts.

### 2.4 Webhook subscription (comment automation)
1. In the Meta app dashboard, go to **Webhooks** and add the **Instagram** product.
2. Set the callback URL to `https://your-domain/api/social/instagram/webhook`.
3. Set the verify token to the value of `INSTAGRAM_WEBHOOK_VERIFY_TOKEN`.
4. Subscribe to the `comments` field for your Instagram account.
5. The webhook validates `X-Hub-Signature-256` against the raw request body using `META_APP_SECRET`.

## 3. Database migrations

Apply migrations in filename order to a staging Supabase project first. Do not apply to production without separate approval.

Migration files:

| File | Purpose |
|---|---|
| `supabase/migrations/202611260001_create_social_automation.sql` | Creates `social_accounts`, `automation_rules`, `automation_logs` (shared Instagram/YouTube foundation) |
| `supabase/migrations/202612010001_create_instagram_reel_automation.sql` | Creates Instagram tables: `instagram_account_credentials`, `instagram_reels`, `instagram_reel_automations`, `instagram_comment_events`; URL validator; SECURITY DEFINER functions; RLS policies |
| `supabase/migrations/202612010002_instagram_oauth_credentials_support.sql` | Adds `instagram_oauth_states` table and credential status columns |
| `supabase/migrations/202612010003_instagram_oauth_atomic_security.sql` | Creates connection transitions, deauthorization receipts, and atomic RPCs (`complete_instagram_account_connection`, `disconnect_instagram_account`, `process_instagram_deauthorization`, `claim_instagram_comment_event`); Instagram connection state-change triggers |

Migration ownership requirements:
- Migration 0001 must run as the owner of `public.social_accounts` with `CREATE` on schema `public`.
- Migration 0002 must run as the owner of `public.social_accounts`.
- Migration 0003 must run as the owner of all six Instagram tables and `claim_instagram_comment_event`.

## 4. Staging setup checklist

1. Create a staging Supabase project (never use production credentials for Preview/staging).
2. Apply migrations 0001 through 0003 in filename order to the staging project.
3. Copy `.env.example` to a staging `.env.local` and set staging values for all Instagram environment variables.
4. Register the staging callback URIs in the Meta app (Instagram Login and webhook).
5. Verify admin bootstrap: confirm at least one account has role `admin` in `public.user_roles`.
6. Run the test scripts against staging:
   - `node scripts/instagram-oauth.test.mjs` — OAuth, crypto, and deauthorization unit tests
   - `node scripts/instagram-migration.test.mjs` — migration and URL validator tests
7. Test the settings page: `/admin/social/instagram/settings` (should not return 404).
8. Test OAuth connect → callback → settings flow end-to-end with a test Instagram account.
9. Test Reel sync: `/admin/social/instagram/reels` → Sync Reels button.
10. Test per-Reel automation config: open a synced Reel → configure keyword, resource URL, replies, enable automation.
11. Test comment webhook: trigger a comment on the connected Instagram account → verify it appears in `/admin/social/instagram/comments`.
12. Verify YouTube automation is unaffected: YouTube routes, tables, and configuration remain unchanged.

## 5. API route reference

| Route | Method | Purpose | Auth |
|---|---|---|---|
| `/api/social/instagram/connect` | GET | Start Instagram Login OAuth flow | Admin required |
| `/api/social/instagram/callback` | GET | OAuth callback from Meta; exchanges code for token | Admin required |
| `/api/social/instagram/disconnect` | POST | Disconnect an Instagram account and revoke its token | Admin required |
| `/api/social/instagram/deauthorize` | POST | Meta deauthorization callback (signed request) | App-secret verified |
| `/api/social/instagram/sync` | POST | Sync Instagram Reels into `instagram_reels` table | Admin required |
| `/api/social/instagram/automations` | GET/POST | List or save per-Reel automation configuration | Admin required |
| `/api/social/instagram/comments/claim` | POST | Claim an Instagram comment event for automation processing | Admin required |
| `/api/social/instagram/webhook` | GET/POST | Instagram comment webhook (challenge verification + event ingestion) | App-secret verified |

Pages:
| Page | Path | Purpose |
|---|---|---|
| Overview | `/admin/social/instagram` | Connection status and Reel sync entry point |
| Settings | `/admin/social/instagram/settings` | Connect/disconnect Instagram account; view credential status |
| Reels | `/admin/social/instagram/reels` | Synced Reel library with per-Reel configuration links |
| Configure Reel | `/admin/social/instagram/reels/[reelId]` | Per-Reel keyword, resource URL, reply templates, automation enable |
| Comments | `/admin/social/instagram/comments` | Comment conversation center with claim/reply/delivery status |
| Activity | `/admin/social/instagram/activity` | Automation audit trail logs |

## 6. Security properties

- OAuth state nonce is SHA-256 hashed before storage; only the digest is persisted.
- Nonce is bound to the initiating admin user ID, single-use, and expires after 10 minutes.
- Redirect URI is allowlisted (https only, except `localhost`; exact callback path required).
- Meta provider redirects are rejected (`redirect: "error"`); secret-bearing requests are never followed.
- Access tokens are encrypted with AES-256-GCM using account-bound AAD before storage.
- Decryption validates the account-scoped AAD; wrong account or tampered ciphertext fails.
- Deauthorization requests are HMAC-SHA256 verified using `META_APP_SECRET`.
- All state-changing database operations go through SECURITY DEFINER RPCs granted only to `service_role`.
- Direct Instagram connection state changes on `social_accounts` are blocked by a trigger.
- RLS is enabled on all Instagram tables; grants are restricted to `service_role` and authenticated admins via `is_admin()`.
- Webhook signatures are verified with `timingSafeEqual` against `META_APP_SECRET`.
- Instagram tables are provider-isolated; YouTube tables and routes are not modified.

## 7. Deployment checklist

Staging (Vercel Preview):
1. Push the `fix/instagram-settings-404` branch to origin (separate approval required).
2. Vercel automatically creates a Preview deployment for the branch.
3. Set all Instagram environment variables in the Vercel Preview project settings (staging values only — never production credentials).
4. Verify the Preview can reach the staging Supabase project.
5. Run the test checklist in Section 4 against the Preview URL.
6. Confirm YouTube functionality remains intact on the Preview.

Production:
- Do not deploy or change production settings without separate approval.
- Production environment variables must be set in the Vercel Production project settings.
- Production Meta app redirect URIs must use the production domain.
- Apply migrations to production only after separate approval and a staging dry-run.

## 8. Known limitations and required Meta actions

- **Meta app review**: `instagram_business_basic`, `instagram_business_manage_comments`, and `instagram_business_manage_messages` require app review before non-admin Meta users can connect accounts.
- **Instagram professional account**: The connected account must be an Instagram professional (business/creator) account.
- **Token expiry**: Long-lived tokens expire; reconnection is required when expired. Automatic token refresh is not implemented in this phase.
- **Private replies**: Meta restricts private replies to one message per comment within 7 days; Live comments are eligible only during broadcast. Meta may reject ineligible requests.
- **Webhook field**: Subscribe the app/account to the `comments` webhook field in the Meta dashboard.
- **Database migrations**: Not yet applied to any Supabase project. Apply to staging first, then production only with approval.
- **YouTube isolation**: This integration does not touch YouTube tables, routes, or configuration.

## 9. Test commands

```bash
# OAuth, crypto, deauthorization unit tests
node scripts/instagram-oauth.test.mjs

# Migration and URL validator tests
node scripts/instagram-migration.test.mjs

# ESLint on Instagram files
npx eslint src/lib/instagram src/app/api/social/instagram src/app/admin/social/instagram src/components/admin/instagram-automation-navigation.tsx src/components/admin/sync-reels-button.tsx src/components/admin/reel-config-form.tsx

# TypeScript check
npx tsc --noEmit
```
