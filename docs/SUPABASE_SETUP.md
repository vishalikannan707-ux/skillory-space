# Supabase setup

Use these steps to connect the existing Supabase project to local development and production without sharing any credentials.

## 1. Open your project

You already created the Supabase project. Open it in your Supabase dashboard, then open Project Settings and API keys. Copy the project URL and publishable/anon key. Keep the database password and all secret keys private; do not paste credentials into chat.

## 2. Configure local environment variables

Copy `.env.example` to `.env.local` and set:

```text
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
# Or use the legacy anon key if your project does not have a publishable key:
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-secret-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Keep `SUPABASE_SERVICE_ROLE_KEY` only in `.env.local` and the hosting provider's server environment. Never prefix it with `NEXT_PUBLIC_`, expose it to browser code, or commit it. The `.gitignore` already excludes `.env.local`.

## 3. Apply the migration

First inspect the target project's migration history (for example with `supabase migration list`) and compare it with the live schema. Apply only migrations that are not already present, in filename order. Do not blindly re-run migrations that were previously applied through the SQL Editor; several original files contain non-idempotent policy creation statements.

For a new project, apply these files one at a time:

```text
supabase/migrations/202611250001_create_profiles_roles.sql
supabase/migrations/202611250002_create_store.sql
supabase/migrations/202611250003_create_private_product_storage.sql
supabase/migrations/202611250004_create_orders_payments_entitlements.sql
supabase/migrations/202611250005_create_leads_newsletter_email.sql
supabase/migrations/202611260001_create_social_automation.sql
supabase/migrations/202611260002_create_ai_assistant.sql
supabase/migrations/202611260003_create_social_analytics.sql
supabase/migrations/202611290001_require_confirmed_admin.sql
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
- Set the Site URL to `https://the-skillory-space.vercel.app` for production.
- Add these exact callback URLs to the Redirect URLs allow list:
  - `http://localhost:3000/auth/confirm`
  - `https://the-skillory-space.vercel.app/auth/confirm`
- The password reset email also returns through `/auth/confirm?next=/reset-password`; the callback exchanges the one-time code and redirects to `/reset-password`.
- Set `NEXT_PUBLIC_APP_URL=http://localhost:3000` locally and `NEXT_PUBLIC_APP_URL=https://the-skillory-space.vercel.app` in Vercel Production variables. Production callbacks require HTTPS; local development defaults to localhost.
- Keep the service-role key server-only. Browser and server auth clients use the publishable key, with the legacy anon-key variable supported as a fallback.
- In Vercel Production, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL`. Add provider keys only when the corresponding feature is ready; never expose server secrets as `NEXT_PUBLIC_` variables.

## 5. Create the first administrator

Register a normal account, confirm it by email, then set that account's role through the Supabase SQL Editor:

```sql
do $$
declare
  target_user_id uuid := 'replace-with-the-auth-user-uuid';
begin
  if not exists (
    select 1
    from auth.users
    where id = target_user_id
      and email_confirmed_at is not null
  ) then
    raise exception 'Administrator must be an email-confirmed account';
  end if;

  update public.user_roles
  set role = 'admin'
  where user_id = target_user_id;

  if not found then
    raise exception 'No role row exists for this account';
  end if;
end;
$$;
```

Run the final migration above before bootstrapping. It rejects assigning the admin role unless the account has a confirmed email, makes `is_admin()` ignore unconfirmed accounts, adds RLS access to product files/products only for active entitlements, and adds a server-verified free-product claim function. The server-side admin guard also checks confirmation and reads `user_roles` under RLS. Every new account is assigned the customer role by the existing signup trigger. Do not change that default or grant admin through user-editable metadata. This is only an initial bootstrap action; future admin management should use a protected server workflow.

Before promotion, inspect existing admin rows without changing them:

```sql
select roles.user_id, users.email, users.email_confirmed_at
from public.user_roles as roles
join auth.users as users on users.id = roles.user_id
where roles.role = 'admin'
  and users.email_confirmed_at is null;
```

The migration prevents these rows from authorizing admin access, but does not modify existing accounts. Review any returned rows and demote only after confirming the account should not remain an administrator.
