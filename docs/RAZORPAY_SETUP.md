# Razorpay setup

No live Razorpay credentials are configured. Payment operations remain disabled until a verified merchant account is available.

## 1. Merchant account

Complete Razorpay account verification and confirm supported payment methods and settlement rules.

Do not add credentials until the account is ready for testing.

## 2. Local environment

Set these placeholder variables only in `.env.local`:

```text
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Never commit real values or expose `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` in client code.

## 3. Database migrations

Apply:

```text
supabase/migrations/202611250004_create_orders_payments_entitlements.sql
```

Set `SUPABASE_SERVICE_ROLE_KEY` in the server environment. Keep it out of `.env.example` values and all browser code.

## 4. Webhook

Create a Razorpay webhook for the deployed URL:

```text
https://your-domain/api/payments/webhook
```

For local development, use an approved tunnel during testing. The signing secret must match `RAZORPAY_WEBHOOK_SECRET`.

## 5. Required test cases

- Failed payment creates no entitlement.
- Captured payment creates exactly one entitlement.
- Repeated webhook delivery creates no duplicate payment or entitlement.
- Payment amount and currency match the server-calculated order.
- A customer cannot verify another customer's order.
- Duplicate payment IDs are rejected or safely deduplicated.
- Refund status is reviewed before entitlement removal is considered.
