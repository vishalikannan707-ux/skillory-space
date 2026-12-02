-- Integration test for the claim gate. Run after migrations in a disposable
-- Supabase/PostgreSQL database; the outer transaction rolls back all fixtures.
BEGIN;

DO $$
DECLARE
  v_account_id uuid;
  v_reel_id uuid;
  v_automation_id uuid;
  v_claimed boolean;
BEGIN
  INSERT INTO public.social_accounts (
    provider, provider_account_id, account_name, enabled
  )
  VALUES (
    'instagram', 'claim-test-' || pg_catalog.gen_random_uuid()::text,
    'claim-test-account', false
  )
  RETURNING id INTO v_account_id;

  INSERT INTO public.instagram_account_credentials (
    social_account_id, provider, token_ciphertext, encryption_key_version,
    token_expires_at, connection_status
  ) VALUES (
    v_account_id, 'instagram', 'test-only-ciphertext', 'v1',
    pg_catalog.clock_timestamp() + interval '1 hour', 'connected'
  );

  INSERT INTO public.instagram_reels (social_account_id, instagram_media_id)
  VALUES (v_account_id, 'claim-test-reel')
  RETURNING id INTO v_reel_id;

  SELECT id INTO v_automation_id
    FROM public.instagram_reel_automations
   WHERE reel_id = v_reel_id;

  UPDATE public.instagram_reel_automations
     SET approval_mode = 'automatic',
         keyword = 'resource',
         resource_url = 'https://example.test/resource',
         public_reply_template = 'Thanks!',
         enabled = true
   WHERE id = v_automation_id;

  SELECT c.claimed INTO v_claimed
    FROM public.claim_instagram_comment_event(
      v_account_id,
      v_reel_id,
      v_automation_id,
      'claim-test-comment'
    ) AS c;

  IF v_claimed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Event must not be claimed while Instagram account is disabled';
  END IF;

  UPDATE public.social_accounts
     SET enabled = true
   WHERE id = v_account_id
     AND provider = 'instagram';

  SELECT c.claimed INTO v_claimed
    FROM public.claim_instagram_comment_event(
      v_account_id,
      v_reel_id,
      v_automation_id,
      'claim-test-comment'
    ) AS c;

  IF v_claimed IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Event should be claimable after enabling Instagram account';
  END IF;
END;
$$;

ROLLBACK;
