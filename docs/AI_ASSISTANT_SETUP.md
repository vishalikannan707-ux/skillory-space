# Skillory AI setup

The AI assistant is disabled by default. It requires the AI migration, Supabase server credentials, an OpenAI API key/model, and an administrator enabling it.

## Configure

1. Apply `supabase/migrations/202611260002_create_ai_assistant.sql`.
2. Set `OPENAI_API_KEY` and `OPENAI_MODEL` in `.env.local` and in the server deployment environment.
3. Keep the API key server-only; it is never sent to the browser.
4. Review the privacy policy and disclose that assistant conversations are stored for support and quality review.
5. In Admin → AI, enable the assistant only after the setup is verified.

The current assistant only uses a small verified FAQ set and published product information. It does not retrieve order status, process refunds, or access customer records. Requests are limited to 10 per minute per server-observed client IP. Failures are shown to the user rather than replaced with invented answers.
