# Supabase setup

The application is prepared for Supabase, but no live project or credentials are configured.

## 1. Open your project

You already created the Supabase project. Open it in your Supabase dashboard, then open Project Settings and API keys. Copy the project URL and publishable/anon key. Keep the database password and all secret keys private; do not paste credentials into chat.

## 2. Configure local environment variables

Copy `.env.example` to `.env.local` and set:

```text
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-secret-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Keep `SUPABASE_SERVICE_ROLE_KEY` only in `.env.local` and the hosting provider's server environment. Never prefix it with `NEXT_PUBLIC_`, expose it to browser code, or commit it. The `.gitignore` already excludes `.env.local`.

## 3. Apply the migration

Open the Supabase SQL Editor and run each file below separately, in this order:

```text
supabase/migrations/202611250001_create_profiles_roles.sql
supabase/migrations/202611250002_create_store.sql
supabase/migrations/202611250003_create_private_product_storage.sql
supabase/migrations/202611250004_create_orders_payments_entitlements.sql
supabase/migrations/202611250005_create_leads_newsletter_email.sql
supabase/migrations/202611260001_create_social_automation.sql
supabase/migrations/202611260002_create_ai_assistant.sql
supabase/migrations/202611260003_create_social_analytics.sql
```

In order, these create:

- `public.profiles`
- `public.user_roles`
- automatic profile and customer-role creation
- basic customer profile and role RLS policies
- an `is_admin()` server function

## 4. Configure authentication

In Supabase Authentication settings:

- Enable email/password authentication.
- For local development, set the site URL to `http://localhost:3000` and add `http://localhost:3000/auth/confirm`.
- For production, set the Supabase site URL to `https://the-skillory-space.vercel.app`.
- In Supabase Redirect URLs, add `https://the-skillory-space.vercel.app/auth/confirm` and `https://the-skillory-space.vercel.app/reset-password`.
- Set `NEXT_PUBLIC_APP_URL=https://the-skillory-space.vercel.app` in Vercel Production variables. The application also forces this production origin when `VERCEL_ENV=production`.

## 5. Create the first administrator

Register a normal account, confirm it by email, then set that account's role through the Supabase SQL Editor:

```sql
update public.user_roles
set role = 'admin'
where user_id = 'replace-with-the-auth-user-uuid';
```

This is only an initial bootstrap action. Future admin management should use a protected server workflow.
