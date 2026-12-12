BEGIN;

-- Keep SECURITY DEFINER ownership deterministic without assuming a postgres role.
DO $$
DECLARE
  v_role_oid oid;
BEGIN
  SELECT oid INTO v_role_oid
    FROM pg_catalog.pg_roles
   WHERE rolname = current_user;
  IF v_role_oid IS NULL OR NOT EXISTS (
    SELECT 1
      FROM pg_catalog.pg_class AS c
      JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname = 'social_accounts'
       AND c.relowner = v_role_oid
  ) THEN
    RAISE EXCEPTION 'Run this migration as the owner of public.social_accounts';
  END IF;
END;
$$;

CREATE TABLE public.instagram_oauth_states (
  nonce_hash text PRIMARY KEY
    CHECK (nonce_hash ~ '^[0-9a-f]{64}$'),
  initiating_admin_user_id uuid NOT NULL
    REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  CONSTRAINT instagram_oauth_state_expiry_valid
    CHECK (expires_at > created_at),
  CONSTRAINT instagram_oauth_state_consumption_valid
    CHECK (consumed_at IS NULL OR consumed_at >= created_at)
);

CREATE INDEX instagram_oauth_states_expiry_idx
  ON public.instagram_oauth_states (expires_at)
  WHERE consumed_at IS NULL;

ALTER TABLE public.instagram_oauth_states ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.instagram_oauth_states FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.instagram_oauth_states TO service_role;
CREATE POLICY instagram_oauth_states_service_role
  ON public.instagram_oauth_states
  FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE public.instagram_account_credentials
  ADD COLUMN connection_status text NOT NULL DEFAULT 'connected'
    CHECK (connection_status IN ('connected', 'expired', 'revoked', 'disconnected')),
  ADD COLUMN requested_scopes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN connected_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  ADD COLUMN last_validated_at timestamptz,
  ADD COLUMN last_error_code text,
  ALTER COLUMN token_ciphertext DROP NOT NULL,
  ALTER COLUMN encryption_key_version DROP NOT NULL,
  ADD CONSTRAINT instagram_credentials_connected_has_ciphertext
    CHECK (
      connection_status <> 'connected'
      OR (token_ciphertext IS NOT NULL AND encryption_key_version IS NOT NULL)
    );

COMMIT;
