BEGIN;

-- This migration creates SECURITY DEFINER functions and changes grants on the
-- existing account/credential tables. Run it as the owner of every table
-- listed here; no ownership transfer is attempted.
DO $preflight$
DECLARE
  v_missing text;
BEGIN
  SELECT pg_catalog.string_agg(x.table_name, ', ')
    INTO v_missing
    FROM (VALUES
      ('social_accounts'),
      ('instagram_account_credentials'),
      ('instagram_oauth_states'),
      ('instagram_reels'),
      ('instagram_reel_automations'),
      ('instagram_comment_events')
    ) AS x(table_name)
    LEFT JOIN pg_catalog.pg_class AS c
      ON c.relnamespace = 'public'::pg_catalog.regnamespace
     AND c.relname = x.table_name
    WHERE c.oid IS NULL OR c.relowner <> (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = current_user);
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Run this migration as the owner of public tables: %', v_missing;
  END IF;
  IF EXISTS (
    SELECT 1
      FROM pg_catalog.pg_proc AS p
     WHERE p.oid = pg_catalog.to_regprocedure(
       'public.claim_instagram_comment_event(uuid,uuid,uuid,text,text,text,text,timestamp with time zone,integer)'
     )
       AND p.proowner <> (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = current_user)
  ) THEN
    RAISE EXCEPTION 'Run this migration as the owner of public.claim_instagram_comment_event';
  END IF;
END;
$preflight$;

CREATE TABLE public.instagram_connection_transitions (
  provider_account_id text PRIMARY KEY CHECK (btrim(provider_account_id) <> ''),
  last_transition_at timestamptz NOT NULL DEFAULT '-infinity'::timestamptz,
  connection_state text NOT NULL DEFAULT 'disconnected'
    CHECK (connection_state IN ('connected', 'disconnected', 'revoked'))
);

CREATE TABLE public.instagram_deauthorization_receipts (
  request_sha256 text PRIMARY KEY CHECK (request_sha256 ~ '^[0-9a-f]{64}$'),
  provider_account_id text NOT NULL CHECK (btrim(provider_account_id) <> ''),
  received_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp()
);

ALTER TABLE public.instagram_connection_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_deauthorization_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.instagram_connection_transitions FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public.instagram_deauthorization_receipts FROM PUBLIC, anon, authenticated, service_role;

-- Preserve the existing shared social_accounts grants and YouTube update path.
-- Authenticated admins may edit display names, but connection identity/state for
-- Instagram changes only through the trusted SECURITY DEFINER transitions.
CREATE FUNCTION public.prevent_direct_instagram_connection_state_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF auth.role() = 'authenticated'
     AND (OLD.provider = 'instagram' OR NEW.provider = 'instagram')
     AND (
       NEW.id IS DISTINCT FROM OLD.id
       OR NEW.provider IS DISTINCT FROM OLD.provider
       OR NEW.provider_account_id IS DISTINCT FROM OLD.provider_account_id
       OR NEW.enabled IS DISTINCT FROM OLD.enabled
     ) THEN
    RAISE EXCEPTION 'Instagram connection state must use the controlled transition';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER social_accounts_control_instagram_connection_state
  BEFORE UPDATE ON public.social_accounts
  FOR EACH ROW EXECUTE FUNCTION public.prevent_direct_instagram_connection_state_changes();

CREATE FUNCTION public.enforce_instagram_account_has_credential()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF NEW.provider = 'instagram' AND NEW.enabled AND NOT EXISTS (
    SELECT 1
      FROM public.instagram_account_credentials AS c
     WHERE c.social_account_id = NEW.id
       AND c.provider = 'instagram'
       AND c.connection_status = 'connected'
       AND c.token_ciphertext IS NOT NULL
       AND c.encryption_key_version IS NOT NULL
       AND c.token_expires_at > pg_catalog.clock_timestamp()
  ) THEN
    RAISE EXCEPTION 'Instagram account requires a valid connected credential';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER social_accounts_require_instagram_credential
  BEFORE INSERT OR UPDATE OF enabled ON public.social_accounts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_instagram_account_has_credential();

CREATE FUNCTION public.enforce_instagram_credential_account_state()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_enabled boolean;
BEGIN
  IF TG_OP = 'DELETE' THEN
    SELECT sa.enabled INTO v_enabled
      FROM public.social_accounts AS sa
     WHERE sa.id = OLD.social_account_id AND sa.provider = 'instagram'
     FOR UPDATE;
    IF COALESCE(v_enabled, false) THEN
      RAISE EXCEPTION 'Disable Instagram account before removing its credential';
    END IF;
    RETURN OLD;
  END IF;

  SELECT sa.enabled INTO v_enabled
    FROM public.social_accounts AS sa
   WHERE sa.id = NEW.social_account_id AND sa.provider = 'instagram'
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Instagram credential must match an Instagram account';
  END IF;
  IF v_enabled AND (
    NEW.connection_status <> 'connected'
    OR NEW.token_ciphertext IS NULL
    OR NEW.encryption_key_version IS NULL
    OR NEW.token_expires_at IS NULL
    OR NEW.token_expires_at <= pg_catalog.clock_timestamp()
  ) THEN
    RAISE EXCEPTION 'Disable Instagram account before revoking its credential';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER instagram_credentials_require_safe_account_state
  BEFORE INSERT OR UPDATE OR DELETE ON public.instagram_account_credentials
  FOR EACH ROW EXECUTE FUNCTION public.enforce_instagram_credential_account_state();

CREATE FUNCTION public.complete_instagram_account_connection(
  p_nonce_hash text,
  p_admin_user_id uuid,
  p_social_account_id uuid,
  p_provider_account_id text,
  p_account_name text,
  p_token_ciphertext text,
  p_encryption_key_version text,
  p_token_expires_at timestamptz,
  p_requested_scopes text[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_state_created_at timestamptz;
  v_guard public.instagram_connection_transitions%ROWTYPE;
  v_account_id uuid;
  v_now timestamptz := pg_catalog.clock_timestamp();
BEGIN
  IF p_nonce_hash !~ '^[0-9a-f]{64}$'
     OR p_provider_account_id IS NULL OR btrim(p_provider_account_id) = ''
     OR p_account_name IS NULL OR btrim(p_account_name) = ''
     OR p_token_ciphertext IS NULL OR p_token_ciphertext = ''
     OR p_encryption_key_version IS NULL OR p_encryption_key_version = ''
     OR p_token_expires_at IS NULL OR p_token_expires_at <= v_now THEN
    RETURN false;
  END IF;

  SELECT s.created_at INTO v_state_created_at
    FROM public.instagram_oauth_states AS s
   WHERE s.nonce_hash = p_nonce_hash
     AND s.initiating_admin_user_id = p_admin_user_id
     AND s.consumed_at IS NOT NULL
     AND s.consumed_at < s.expires_at
   FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  INSERT INTO public.instagram_connection_transitions(provider_account_id)
  VALUES (p_provider_account_id)
  ON CONFLICT (provider_account_id) DO NOTHING;
  SELECT g.* INTO v_guard
    FROM public.instagram_connection_transitions AS g
   WHERE g.provider_account_id = p_provider_account_id
   FOR UPDATE;
  IF v_state_created_at <= v_guard.last_transition_at THEN RETURN false; END IF;

  INSERT INTO public.social_accounts (
    id, provider, provider_account_id, account_name, enabled, updated_at
  ) VALUES (
    p_social_account_id, 'instagram', p_provider_account_id,
    btrim(p_account_name), false, v_now
  )
  ON CONFLICT (provider, provider_account_id) DO UPDATE
    SET account_name = EXCLUDED.account_name,
        updated_at = EXCLUDED.updated_at
  RETURNING id INTO v_account_id;
  IF v_account_id <> p_social_account_id THEN
    RAISE EXCEPTION 'Instagram account identity conflict';
  END IF;

  INSERT INTO public.instagram_account_credentials (
    social_account_id, provider, token_ciphertext, encryption_key_version,
    token_expires_at, connection_status, requested_scopes, connected_at,
    last_validated_at, last_error_code, updated_at
  ) VALUES (
    v_account_id, 'instagram', p_token_ciphertext, p_encryption_key_version,
    p_token_expires_at, 'connected', COALESCE(p_requested_scopes, '{}'),
    v_now, v_now, NULL, v_now
  )
  ON CONFLICT (social_account_id) DO UPDATE
    SET token_ciphertext = EXCLUDED.token_ciphertext,
        encryption_key_version = EXCLUDED.encryption_key_version,
        token_expires_at = EXCLUDED.token_expires_at,
        connection_status = 'connected',
        requested_scopes = EXCLUDED.requested_scopes,
        connected_at = EXCLUDED.connected_at,
        last_validated_at = EXCLUDED.last_validated_at,
        last_error_code = NULL,
        updated_at = EXCLUDED.updated_at;

  UPDATE public.social_accounts
     SET enabled = true, updated_at = v_now
   WHERE id = v_account_id AND provider = 'instagram';
  UPDATE public.instagram_connection_transitions
     SET last_transition_at = v_now, connection_state = 'connected'
   WHERE provider_account_id = p_provider_account_id;
  RETURN true;
END;
$function$;

CREATE FUNCTION public.disconnect_instagram_account(p_social_account_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_provider_account_id text;
  v_now timestamptz := pg_catalog.clock_timestamp();
BEGIN
  SELECT sa.provider_account_id INTO v_provider_account_id
    FROM public.social_accounts AS sa
   WHERE sa.id = p_social_account_id AND sa.provider = 'instagram';
  IF NOT FOUND THEN RETURN false; END IF;

  INSERT INTO public.instagram_connection_transitions(provider_account_id)
  VALUES (v_provider_account_id)
  ON CONFLICT (provider_account_id) DO NOTHING;
  PERFORM 1 FROM public.instagram_connection_transitions AS g
   WHERE g.provider_account_id = v_provider_account_id FOR UPDATE;
  PERFORM 1 FROM public.social_accounts AS sa
   WHERE sa.id = p_social_account_id AND sa.provider = 'instagram' FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  UPDATE public.social_accounts SET enabled = false, updated_at = v_now
   WHERE id = p_social_account_id AND provider = 'instagram';
  UPDATE public.instagram_account_credentials
     SET token_ciphertext = NULL, encryption_key_version = NULL,
         token_expires_at = NULL, connection_status = 'disconnected',
         requested_scopes = '{}', last_error_code = NULL, updated_at = v_now
   WHERE social_account_id = p_social_account_id AND provider = 'instagram';
  UPDATE public.instagram_connection_transitions
     SET last_transition_at = v_now, connection_state = 'disconnected'
   WHERE provider_account_id = v_provider_account_id;
  RETURN true;
END;
$function$;

CREATE FUNCTION public.process_instagram_deauthorization(
  p_request_sha256 text, p_provider_account_id text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_inserted text;
BEGIN
  IF p_request_sha256 !~ '^[0-9a-f]{64}$'
     OR p_provider_account_id IS NULL OR btrim(p_provider_account_id) = '' THEN
    RETURN false;
  END IF;

  INSERT INTO public.instagram_deauthorization_receipts(request_sha256, provider_account_id)
  VALUES (p_request_sha256, p_provider_account_id)
  ON CONFLICT (request_sha256) DO NOTHING
  RETURNING request_sha256 INTO v_inserted;
  IF v_inserted IS NULL THEN RETURN false; END IF;

  INSERT INTO public.instagram_connection_transitions(provider_account_id)
  VALUES (p_provider_account_id)
  ON CONFLICT (provider_account_id) DO NOTHING;
  PERFORM 1 FROM public.instagram_connection_transitions AS g
   WHERE g.provider_account_id = p_provider_account_id FOR UPDATE;

  UPDATE public.social_accounts
     SET enabled = false, updated_at = v_now
   WHERE provider = 'instagram' AND provider_account_id = p_provider_account_id;
  UPDATE public.instagram_account_credentials AS c
     SET token_ciphertext = NULL, encryption_key_version = NULL,
         token_expires_at = NULL, connection_status = 'revoked',
         requested_scopes = '{}', last_error_code = 'authorization_revoked',
         updated_at = v_now
    FROM public.social_accounts AS sa
   WHERE sa.id = c.social_account_id
     AND sa.provider = 'instagram'
     AND sa.provider_account_id = p_provider_account_id;
  UPDATE public.instagram_connection_transitions
     SET last_transition_at = v_now, connection_state = 'revoked'
   WHERE provider_account_id = p_provider_account_id;
  RETURN true;
END;
$function$;

-- Replace only the Instagram event claim function. YouTube tables and claim
-- paths are not changed.
CREATE OR REPLACE FUNCTION public.claim_instagram_comment_event(
  p_social_account_id uuid,
  p_reel_id uuid,
  p_automation_id uuid,
  p_instagram_comment_id text,
  p_comment_text text DEFAULT NULL,
  p_commenter_id text DEFAULT NULL,
  p_commenter_username text DEFAULT NULL,
  p_commented_at timestamptz DEFAULT NULL,
  p_lease_seconds integer DEFAULT 120
)
RETURNS TABLE (event_id uuid, claim_token uuid, claimed boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_event_id uuid;
  v_claim_token uuid;
BEGIN
  IF p_lease_seconds IS NULL OR p_lease_seconds < 15 OR p_lease_seconds > 900 THEN
    RAISE EXCEPTION 'Lease duration out of range';
  END IF;
  IF p_instagram_comment_id IS NULL OR btrim(p_instagram_comment_id) = '' THEN
    RAISE EXCEPTION 'Instagram comment ID is required';
  END IF;

  INSERT INTO public.instagram_comment_events (
    social_account_id, provider, reel_id, automation_id,
    instagram_comment_id, comment_text, commenter_id, commenter_username,
    commented_at, approval_mode, approval_status,
    public_reply_status, private_reply_status
  )
  SELECT p_social_account_id, 'instagram', r.id, a.id,
         btrim(p_instagram_comment_id), p_comment_text, p_commenter_id,
         p_commenter_username, p_commented_at, a.approval_mode,
         CASE WHEN a.approval_mode = 'automatic' THEN 'not_required' ELSE 'pending' END,
         CASE WHEN NULLIF(btrim(a.public_reply_template), '') IS NULL
           THEN 'not_required' ELSE 'pending' END,
         CASE WHEN NULLIF(btrim(a.private_reply_template), '') IS NULL
           THEN 'not_required' ELSE 'pending' END
    FROM public.instagram_reels AS r
    JOIN public.instagram_reel_automations AS a ON a.reel_id = r.id
    JOIN public.social_accounts AS sa
      ON sa.id = r.social_account_id AND sa.provider = 'instagram'
   WHERE r.id = p_reel_id
     AND r.social_account_id = p_social_account_id
     AND a.id = p_automation_id
  ON CONFLICT (social_account_id, instagram_comment_id) DO NOTHING;

  SELECT e.id INTO v_event_id
    FROM public.instagram_comment_events AS e
   WHERE e.social_account_id = p_social_account_id
     AND e.instagram_comment_id = btrim(p_instagram_comment_id)
     AND e.reel_id = p_reel_id
     AND e.automation_id = p_automation_id;
  IF v_event_id IS NULL THEN
    RETURN QUERY SELECT NULL::uuid, NULL::uuid, false;
    RETURN;
  END IF;

  -- Serialize a new claim against disconnect/revocation. Connection transitions
  -- lock the account before changing the credential; this share lock makes a
  -- claim either precede that transition or observe its committed result.
  PERFORM 1
    FROM public.social_accounts AS sa
    JOIN public.instagram_account_credentials AS c
      ON c.social_account_id = sa.id AND c.provider = sa.provider
   WHERE sa.id = p_social_account_id
     AND sa.provider = 'instagram'
     AND sa.enabled
     AND c.connection_status = 'connected'
     AND c.token_ciphertext IS NOT NULL
     AND c.encryption_key_version IS NOT NULL
     AND c.token_expires_at > pg_catalog.clock_timestamp()
   FOR SHARE OF sa, c;
  IF NOT FOUND THEN
    RETURN QUERY SELECT v_event_id, NULL::uuid, false;
    RETURN;
  END IF;

  UPDATE public.instagram_comment_events AS e
     SET event_status = 'needs_review',
         public_reply_status = CASE WHEN e.public_reply_status = 'sending' THEN 'unknown' ELSE e.public_reply_status END,
         private_reply_status = CASE WHEN e.private_reply_status = 'sending' THEN 'unknown' ELSE e.private_reply_status END,
         resource_delivery_status = CASE WHEN e.resource_delivery_status = 'sending' THEN 'unknown' ELSE e.resource_delivery_status END,
         claim_token = NULL, lease_expires_at = NULL,
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = v_event_id AND e.event_status = 'processing'
     AND e.lease_expires_at <= pg_catalog.clock_timestamp()
     AND (e.public_reply_status = 'sending' OR e.private_reply_status = 'sending'
       OR e.resource_delivery_status = 'sending');

  v_claim_token := pg_catalog.gen_random_uuid();
  UPDATE public.instagram_comment_events AS e
     SET event_status = 'processing', claim_token = v_claim_token,
         lease_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_lease_seconds),
         claim_attempts = e.claim_attempts + 1,
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = v_event_id
     AND (e.event_status IN ('pending', 'retryable')
       OR (e.event_status = 'processing' AND e.lease_expires_at <= pg_catalog.clock_timestamp()))
     AND e.public_reply_status NOT IN ('sending', 'unknown')
     AND e.private_reply_status NOT IN ('sending', 'unknown')
     AND e.resource_delivery_status NOT IN ('sending', 'unknown')
     AND EXISTS (
       SELECT 1 FROM public.instagram_reel_automations AS a
        WHERE a.id = e.automation_id AND a.reel_id = e.reel_id AND a.enabled
          AND a.configuration_status = 'active' AND a.approval_mode = e.approval_mode
     )
     AND EXISTS (
       SELECT 1
         FROM public.social_accounts AS sa
         JOIN public.instagram_account_credentials AS c
           ON c.social_account_id = sa.id AND c.provider = sa.provider
        WHERE sa.id = e.social_account_id AND sa.provider = 'instagram' AND sa.enabled
          AND c.connection_status = 'connected'
          AND c.token_ciphertext IS NOT NULL
          AND c.encryption_key_version IS NOT NULL
          AND c.token_expires_at > pg_catalog.clock_timestamp()
     )
     AND ((e.approval_mode = 'automatic' AND e.approval_status = 'not_required')
       OR (e.approval_mode = 'manual' AND e.approval_status = 'approved'))
  RETURNING e.id INTO v_event_id;

  IF v_event_id IS NULL THEN
    RETURN QUERY SELECT e.id, NULL::uuid, false
      FROM public.instagram_comment_events AS e
     WHERE e.social_account_id = p_social_account_id
       AND e.instagram_comment_id = btrim(p_instagram_comment_id)
       AND e.reel_id = p_reel_id AND e.automation_id = p_automation_id;
    RETURN;
  END IF;
  RETURN QUERY SELECT v_event_id, v_claim_token, true;
END;
$function$;

REVOKE ALL ON FUNCTION public.enforce_instagram_account_has_credential() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.enforce_instagram_credential_account_state() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.prevent_direct_instagram_connection_state_changes() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_instagram_account_connection(text, uuid, uuid, text, text, text, text, timestamptz, text[]) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.disconnect_instagram_account(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.process_instagram_deauthorization(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.claim_instagram_comment_event(uuid, uuid, uuid, text, text, text, text, timestamptz, integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_instagram_account_connection(text, uuid, uuid, text, text, text, text, timestamptz, text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.disconnect_instagram_account(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.process_instagram_deauthorization(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_instagram_comment_event(uuid, uuid, uuid, text, text, text, text, timestamptz, integer) TO service_role;

COMMIT;
