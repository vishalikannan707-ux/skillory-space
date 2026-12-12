-- Focused integration test for migration 003. Run after all repository
-- migrations in a disposable Supabase database as the schema owner. The
-- transaction rolls back all fixtures and temporary trigger changes.
BEGIN;

DO $test$
DECLARE
  v_admin_id uuid := pg_catalog.gen_random_uuid();
  v_account_id uuid := pg_catalog.gen_random_uuid();
  v_reel_id uuid;
  v_automation_id uuid;
  v_claimed boolean;
  v_completed boolean;
  v_first_deauth boolean;
  v_duplicate_deauth boolean;
  v_deleted_credentials integer;
  v_nonce_hash text := pg_catalog.repeat('a', 64);
  v_provider_id text := 'oauth-security-' || pg_catalog.gen_random_uuid()::text;
BEGIN
  INSERT INTO auth.users (id, aud, role, email, encrypted_password, created_at, updated_at)
  VALUES (
    v_admin_id, 'authenticated', 'authenticated',
    'oauth-security-' || v_admin_id::text || '@example.test', '',
    pg_catalog.clock_timestamp(), pg_catalog.clock_timestamp()
  );

  INSERT INTO public.social_accounts (id, provider, provider_account_id, account_name, enabled)
  VALUES (v_account_id, 'instagram', v_provider_id, 'oauth-security-test', false);
  INSERT INTO public.instagram_account_credentials (
    social_account_id, provider, token_ciphertext, encryption_key_version,
    token_expires_at, connection_status
  ) VALUES (
    v_account_id, 'instagram', 'test-ciphertext', 'v1',
    pg_catalog.clock_timestamp() + interval '1 hour', 'connected'
  );
  UPDATE public.social_accounts SET enabled = true WHERE id = v_account_id;

  INSERT INTO public.instagram_oauth_states (
    nonce_hash, initiating_admin_user_id, expires_at, consumed_at, created_at
  ) VALUES (
    v_nonce_hash, v_admin_id, pg_catalog.clock_timestamp() + interval '10 minutes',
    pg_catalog.clock_timestamp(), pg_catalog.clock_timestamp()
  );

  -- A callback started before the disconnect must not reconnect the account.
  IF public.disconnect_instagram_account(v_account_id) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Expected disconnect to complete';
  END IF;
  SELECT public.complete_instagram_account_connection(
    v_nonce_hash, v_admin_id, v_account_id, v_provider_id,
    'oauth-security-test', 'new-test-ciphertext', 'v1',
    pg_catalog.clock_timestamp() + interval '1 hour',
    ARRAY['instagram_business_basic']::text[]
  ) INTO v_completed;
  IF v_completed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'A stale OAuth callback must not re-enable after disconnect';
  END IF;

  -- Disconnect retains the credential row in a disconnected state. Remove
  -- only this fixture's row before testing the credential-less claim path.
  DELETE FROM public.instagram_account_credentials
   WHERE social_account_id = v_account_id
     AND connection_status = 'disconnected';
  GET DIAGNOSTICS v_deleted_credentials = ROW_COUNT;
  IF v_deleted_credentials <> 1 THEN
    RAISE EXCEPTION 'Expected to delete exactly one disconnected fixture credential; deleted %',
      v_deleted_credentials;
  END IF;

  -- Simulate a legacy/misconfigured enabled row with no credential so the
  -- claim function's credential gate is tested independently of enabled=true.
  ALTER TABLE public.social_accounts DISABLE TRIGGER social_accounts_require_instagram_credential;
  UPDATE public.social_accounts SET enabled = true WHERE id = v_account_id;
  ALTER TABLE public.social_accounts ENABLE TRIGGER social_accounts_require_instagram_credential;

  INSERT INTO public.instagram_reels (social_account_id, instagram_media_id)
  VALUES (v_account_id, 'oauth-security-reel')
  RETURNING id INTO v_reel_id;
  SELECT a.id INTO v_automation_id
    FROM public.instagram_reel_automations AS a WHERE a.reel_id = v_reel_id;
  UPDATE public.instagram_reel_automations
     SET approval_mode = 'automatic', keyword = 'resource',
         resource_url = 'https://example.test/resource',
         public_reply_template = 'Thanks!', enabled = true
   WHERE id = v_automation_id;

  SELECT c.claimed INTO v_claimed
    FROM public.claim_instagram_comment_event(
      v_account_id, v_reel_id, v_automation_id, 'credential-gate-comment'
    ) AS c;
  IF v_claimed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'An enabled Instagram account without a credential must not be claimed';
  END IF;

  INSERT INTO public.instagram_account_credentials (
    social_account_id, provider, token_ciphertext, encryption_key_version,
    token_expires_at, connection_status
  ) VALUES (
    v_account_id, 'instagram', 'valid-test-ciphertext', 'v1',
    pg_catalog.clock_timestamp() + interval '1 hour', 'connected'
  );
  SELECT c.claimed INTO v_claimed
    FROM public.claim_instagram_comment_event(
      v_account_id, v_reel_id, v_automation_id, 'credential-gate-comment'
    ) AS c;
  IF v_claimed IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'A connected account with a valid credential should be claimable';
  END IF;

  SELECT public.process_instagram_deauthorization(
    pg_catalog.repeat('b', 64), v_provider_id
  ) INTO v_first_deauth;
  SELECT public.process_instagram_deauthorization(
    pg_catalog.repeat('b', 64), v_provider_id
  ) INTO v_duplicate_deauth;
  IF v_first_deauth IS DISTINCT FROM true OR v_duplicate_deauth IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'A duplicate deauthorization receipt must be idempotently rejected';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.social_accounts
     WHERE id = v_account_id AND enabled
  ) OR EXISTS (
    SELECT 1 FROM public.instagram_account_credentials
     WHERE social_account_id = v_account_id AND connection_status <> 'revoked'
  ) THEN
    RAISE EXCEPTION 'Accepted deauthorization must atomically disable and revoke credentials';
  END IF;
END;
$test$;

ROLLBACK;
