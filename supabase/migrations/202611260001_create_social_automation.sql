
CREATE TABLE IF NOT EXISTS public.social_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('instagram', 'youtube')),
  provider_account_id text NOT NULL,
  account_name text,
  enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_account_id)
);

CREATE TABLE IF NOT EXISTS public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'both'
    CHECK (provider IN ('instagram', 'youtube', 'both')),
  keyword text NOT NULL,
  resource_url text,
  reply_template text,
  active boolean NOT NULL DEFAULT false,
  approval_required boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, keyword)
);

CREATE TABLE IF NOT EXISTS public.automation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('instagram', 'youtube')),
  external_event_id text NOT NULL,
  account_id uuid REFERENCES public.social_accounts(id) ON DELETE SET NULL,
  matched_rule_id uuid REFERENCES public.automation_rules(id) ON DELETE SET NULL,
  comment_text text NOT NULL DEFAULT '',
  commenter_id text,
  reply_draft text,
  status text NOT NULL DEFAULT 'unmatched'
    CHECK (status IN ('unmatched', 'pending_review', 'approved', 'ignored', 'replied', 'failed')),
  error_message text,
  received_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  UNIQUE (provider, external_event_id)
);

CREATE INDEX IF NOT EXISTS automation_rules_active_provider_idx
  ON public.automation_rules(active, provider);

CREATE INDEX IF NOT EXISTS automation_logs_received_idx
  ON public.automation_logs(received_at DESC);

CREATE INDEX IF NOT EXISTS automation_logs_status_idx
  ON public.automation_logs(status, received_at DESC);

ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage social accounts"
  ON public.social_accounts;

CREATE POLICY "Admins can manage social accounts"
  ON public.social_accounts
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage automation rules"
  ON public.automation_rules;

CREATE POLICY "Admins can manage automation rules"
  ON public.automation_rules
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage automation logs"
  ON public.automation_logs;

CREATE POLICY "Admins can manage automation logs"
  ON public.automation_logs
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
