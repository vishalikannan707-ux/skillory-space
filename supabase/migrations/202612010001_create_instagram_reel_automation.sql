BEGIN;

-- Run as the owner of public.social_accounts with CREATE on public. New tables
-- and SECURITY DEFINER functions are owned by this same effective role.
DO $$
DECLARE
  v_migration_role_oid oid;
BEGIN
  SELECT oid
    INTO v_migration_role_oid
    FROM pg_catalog.pg_roles
   WHERE rolname = current_user;

  IF v_migration_role_oid IS NULL
     OR NOT EXISTS (
       SELECT 1
         FROM pg_catalog.pg_class AS c
         JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'social_accounts'
          AND c.relkind IN ('r', 'p')
          AND c.relowner = v_migration_role_oid
     )
  THEN
    RAISE EXCEPTION
      'Run this migration as the owner of public.social_accounts; current role is %',
      current_user;
  END IF;

  IF NOT pg_catalog.has_schema_privilege(current_user, 'public', 'CREATE') THEN
    RAISE EXCEPTION 'Migration role must have CREATE on schema public';
  END IF;

  IF EXISTS (
    SELECT required.role_name
      FROM (VALUES ('anon'), ('authenticated'), ('service_role'))
        AS required(role_name)
     WHERE NOT EXISTS (
       SELECT 1
         FROM pg_catalog.pg_roles AS r
        WHERE r.rolname = required.role_name
     )
  ) THEN
    RAISE EXCEPTION
      'Required Supabase roles anon, authenticated, and service_role must exist';
  END IF;
END;
$$;

-- Required as a composite foreign-key target to guarantee Instagram accounts.
CREATE UNIQUE INDEX social_accounts_id_provider_uidx
  ON public.social_accounts (id, provider);

CREATE OR REPLACE FUNCTION public.is_valid_instagram_resource_url(p_url text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
STRICT
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_match text[];
  v_authority text;
  v_host text;
  v_tail text;
  v_port_text text;
  v_port integer;
  v_ip inet;
  v_labels text[];
  v_label text;
  v_octet text;
  v_octets text[];
  v_without_escapes text;
BEGIN
  IF p_url = ''
     OR p_url ~ '[[:space:][:cntrl:]]'
     OR p_url !~* '^https?://' THEN
    RETURN false;
  END IF;

  -- Strip valid percent-encoded octets; any remaining percent is malformed.
  v_without_escapes :=
    pg_catalog.regexp_replace(p_url, '%[0-9A-Fa-f]{2}', '', 'g');
  IF pg_catalog.strpos(v_without_escapes, '%') > 0 THEN
    RETURN false;
  END IF;

  v_match := pg_catalog.regexp_match(
    p_url,
    '^https?://([^/?#]+)([/?#][^[:space:]]*)?$',
    'i'
  );
  IF v_match IS NULL THEN
    RETURN false;
  END IF;

  v_authority := v_match[1];
  v_tail := v_match[2];

  -- Userinfo is deliberately not accepted.
  IF pg_catalog.strpos(v_authority, '@') > 0 THEN
    RETURN false;
  END IF;

  -- Bracketed IPv6 literals are valid URI hosts; validate their address and
  -- optional port separately from DNS hostnames.
  IF pg_catalog.left(v_authority, 1) = '[' THEN
    v_match := pg_catalog.regexp_match(
      v_authority,
      '^\[([0-9A-Fa-f:.]+)\](:[0-9]{1,5})?$'
    );
    IF v_match IS NULL THEN
      RETURN false;
    END IF;

    BEGIN
      v_ip := v_match[1]::inet;
    EXCEPTION WHEN invalid_text_representation THEN
      RETURN false;
    END;

    IF pg_catalog.family(v_ip) <> 6 THEN
      RETURN false;
    END IF;

    v_port_text := v_match[2];
  ELSE
    IF pg_catalog.strpos(v_authority, ':') > 0 THEN
      v_match := pg_catalog.regexp_match(v_authority, '^([^:]+):([0-9]{1,5})$');
      IF v_match IS NULL THEN
        RETURN false;
      END IF;
      v_host := v_match[1];
      v_port_text := v_match[2];
    ELSE
      v_host := v_authority;
      v_port_text := NULL;
    END IF;

    -- Total DNS hostname length is limited to 253 characters (including a
    -- permitted trailing root dot). Each nonempty label is checked below.
    IF pg_catalog.char_length(v_host) > 253 THEN
      RETURN false;
    END IF;

    IF pg_catalog.right(v_host, 1) = '.' THEN
      v_host := pg_catalog.left(v_host, pg_catalog.char_length(v_host) - 1);
    END IF;
    IF v_host = '' THEN
      RETURN false;
    END IF;

    v_labels := pg_catalog.string_to_array(v_host, '.');
    FOREACH v_label IN ARRAY v_labels LOOP
      IF v_label = ''
         OR pg_catalog.char_length(v_label) > 63
         OR v_label !~ '^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?$' THEN
        RETURN false;
      END IF;
    END LOOP;

    -- Reject malformed dotted-quad IPv4 literals instead of treating them as
    -- ordinary DNS labels.
    IF v_host ~ '^[0-9]+(\.[0-9]+){3}$' THEN
      v_octets := pg_catalog.string_to_array(v_host, '.');
      FOREACH v_octet IN ARRAY v_octets LOOP
        IF pg_catalog.char_length(v_octet) > 3 THEN
          RETURN false;
        END IF;
        IF pg_catalog.char_length(v_octet) > 1
           AND pg_catalog.left(v_octet, 1) = '0' THEN
          RETURN false;
        END IF;
        IF v_octet::integer > 255 THEN
          RETURN false;
        END IF;
      END LOOP;
    END IF;
  END IF;

  IF v_port_text IS NOT NULL THEN
    v_port := pg_catalog.substring(v_port_text, '([0-9]{1,5})$')::integer;
    IF v_port < 1 OR v_port > 65535 THEN
      RETURN false;
    END IF;
  END IF;

  IF v_tail IS NOT NULL THEN
    -- RFC 3986 unreserved and reserved URI characters plus percent escapes.
    -- Raw whitespace, controls, brackets, backslash, braces, angle brackets,
    -- pipe, quotes, and other disallowed characters fail this check.
    IF v_tail ~ '[^A-Za-z0-9._~!$&''()*+,;=:/?@#%-]' THEN
      RETURN false;
    END IF;
    -- A raw # begins the fragment; another raw # is not permitted in it.
    IF v_tail ~ '#.*#' THEN
      RETURN false;
    END IF;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.is_valid_instagram_resource_url(text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_valid_instagram_resource_url(text)
  TO authenticated, service_role;

-- Credentials are encrypted by trusted server code and are never client-readable.
CREATE TABLE public.instagram_account_credentials (
  social_account_id uuid PRIMARY KEY,
  provider text NOT NULL DEFAULT 'instagram'
    CHECK (provider = 'instagram'),
  token_ciphertext text NOT NULL,
  encryption_key_version text NOT NULL,
  token_expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT instagram_credentials_account_fk
    FOREIGN KEY (social_account_id, provider)
    REFERENCES public.social_accounts (id, provider)
    ON DELETE CASCADE
);

CREATE TABLE public.instagram_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  social_account_id uuid NOT NULL,
  provider text NOT NULL DEFAULT 'instagram'
    CHECK (provider = 'instagram'),
  instagram_media_id text NOT NULL,
  caption text,
  permalink text,
  media_type text,
  thumbnail_url text,
  published_at timestamptz,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT instagram_reels_account_fk
    FOREIGN KEY (social_account_id, provider)
    REFERENCES public.social_accounts (id, provider)
    ON DELETE CASCADE,
  CONSTRAINT instagram_reels_media_id_nonempty
    CHECK (length(btrim(instagram_media_id)) > 0),
  CONSTRAINT instagram_reels_account_media_unique
    UNIQUE (social_account_id, instagram_media_id),
  CONSTRAINT instagram_reels_id_account_unique
    UNIQUE (id, social_account_id)
);

CREATE INDEX instagram_reels_account_published_idx
  ON public.instagram_reels (social_account_id, published_at DESC);

CREATE TABLE public.instagram_reel_automations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_id uuid NOT NULL UNIQUE,
  approval_mode text NOT NULL DEFAULT 'manual'
    CHECK (approval_mode IN ('manual', 'automatic')),
  keyword text,
  resource_url text,
  resource_storage_path text,
  public_reply_template text,
  private_reply_template text,
  enabled boolean NOT NULL DEFAULT false,
  configuration_status text GENERATED ALWAYS AS (
    CASE
      WHEN NULLIF(btrim(keyword), '') IS NULL
        OR num_nonnulls(
          NULLIF(btrim(resource_url), ''),
          NULLIF(btrim(resource_storage_path), '')
        ) <> 1
        OR (
          NULLIF(btrim(public_reply_template), '') IS NULL
          AND NULLIF(btrim(private_reply_template), '') IS NULL
        )
      THEN 'waiting_for_setup'
      WHEN enabled THEN 'active'
      ELSE 'configured'
    END
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT instagram_reel_automations_reel_fk
    FOREIGN KEY (reel_id)
    REFERENCES public.instagram_reels (id)
    ON DELETE CASCADE,
  CONSTRAINT instagram_reel_automations_resource_url_valid
    CHECK (
      resource_url IS NULL
      OR (
        resource_url = btrim(resource_url)
        AND public.is_valid_instagram_resource_url(resource_url)
      )
    ),
  CONSTRAINT instagram_reel_automations_storage_path_nonempty
    CHECK (
      resource_storage_path IS NULL
      OR length(btrim(resource_storage_path)) > 0
    ),
  CONSTRAINT instagram_reel_automations_at_most_one_resource
    CHECK (
      num_nonnulls(
        NULLIF(btrim(resource_url), ''),
        NULLIF(btrim(resource_storage_path), '')
      ) <= 1
    ),
  CONSTRAINT instagram_reel_automations_enabled_requires_configuration
    CHECK (
      NOT enabled
      OR (
        NULLIF(btrim(keyword), '') IS NOT NULL
        AND num_nonnulls(
          NULLIF(btrim(resource_url), ''),
          NULLIF(btrim(resource_storage_path), '')
        ) = 1
        AND (
          NULLIF(btrim(public_reply_template), '') IS NOT NULL
          OR NULLIF(btrim(private_reply_template), '') IS NOT NULL
        )
      )
    ),
  CONSTRAINT instagram_reel_automations_id_reel_unique
    UNIQUE (id, reel_id)
);

CREATE INDEX instagram_reel_automations_status_idx
  ON public.instagram_reel_automations (configuration_status);

CREATE TABLE public.instagram_comment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  social_account_id uuid NOT NULL,
  provider text NOT NULL DEFAULT 'instagram'
    CHECK (provider = 'instagram'),
  reel_id uuid NOT NULL,
  automation_id uuid NOT NULL,
  instagram_comment_id text NOT NULL,
  commenter_id text,
  commenter_username text,
  comment_text text,
  commented_at timestamptz,
  received_at timestamptz NOT NULL DEFAULT now(),
  approval_mode text NOT NULL
    CHECK (approval_mode IN ('manual', 'automatic')),
  approval_status text NOT NULL
    CHECK (approval_status IN ('pending', 'approved', 'rejected', 'not_required')),
  event_status text NOT NULL DEFAULT 'pending'
    CHECK (event_status IN (
      'pending', 'processing', 'retryable', 'completed', 'needs_review'
    )),
  claim_token uuid,
  lease_expires_at timestamptz,
  claim_attempts integer NOT NULL DEFAULT 0 CHECK (claim_attempts >= 0),
  public_reply_status text NOT NULL DEFAULT 'pending'
    CHECK (public_reply_status IN (
      'pending', 'sending', 'sent', 'failed_no_effect', 'not_required', 'unknown'
    )),
  public_reply_external_id text,
  public_reply_error_code text,
  public_reply_updated_at timestamptz,
  private_reply_status text NOT NULL DEFAULT 'pending'
    CHECK (private_reply_status IN (
      'pending', 'sending', 'sent', 'failed_no_effect', 'not_required', 'unknown'
    )),
  private_reply_external_id text,
  private_reply_error_code text,
  private_reply_updated_at timestamptz,
  matched_keyword text,
  resource_delivery_status text NOT NULL DEFAULT 'pending'
    CHECK (resource_delivery_status IN (
      'pending', 'sending', 'sent', 'failed_no_effect', 'not_required', 'unknown'
    )),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT instagram_comment_events_account_fk
    FOREIGN KEY (social_account_id, provider)
    REFERENCES public.social_accounts (id, provider)
    ON DELETE CASCADE,
  CONSTRAINT instagram_comment_events_reel_account_fk
    FOREIGN KEY (reel_id, social_account_id)
    REFERENCES public.instagram_reels (id, social_account_id)
    ON DELETE CASCADE,
  CONSTRAINT instagram_comment_events_automation_reel_fk
    FOREIGN KEY (automation_id, reel_id)
    REFERENCES public.instagram_reel_automations (id, reel_id)
    ON DELETE CASCADE,
  CONSTRAINT instagram_comment_events_external_id_nonempty
    CHECK (length(btrim(instagram_comment_id)) > 0),
  CONSTRAINT instagram_comment_events_unique_comment
    UNIQUE (social_account_id, instagram_comment_id),
  CONSTRAINT instagram_comment_events_approval_consistent
    CHECK (
      (
        approval_mode = 'automatic'
        AND approval_status = 'not_required'
        AND reviewed_by IS NULL
        AND reviewed_at IS NULL
      )
      OR
      (
        approval_mode = 'manual'
        AND (
          (approval_status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
          OR
          (approval_status IN ('approved', 'rejected')
           AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
        )
      )
    ),
  CONSTRAINT instagram_comment_events_lease_consistent
    CHECK (
      (event_status = 'processing'
       AND claim_token IS NOT NULL AND lease_expires_at IS NOT NULL)
      OR
      (event_status <> 'processing'
       AND claim_token IS NULL AND lease_expires_at IS NULL)
    )
);

CREATE INDEX instagram_comment_events_reel_created_idx
  ON public.instagram_comment_events (reel_id, created_at DESC);
CREATE INDEX instagram_comment_events_status_lease_idx
  ON public.instagram_comment_events (event_status, lease_expires_at);
CREATE INDEX instagram_comment_events_account_created_idx
  ON public.instagram_comment_events (social_account_id, created_at DESC);

-- All SECURITY DEFINER routines below are owned by the role that created the
-- tables. This assertion ensures those routines can write without relying on
-- caller RLS permissions; FORCE ROW LEVEL SECURITY is not enabled.
DO $$
DECLARE
  v_owner_oid oid;
BEGIN
  SELECT oid INTO v_owner_oid
    FROM pg_catalog.pg_roles
   WHERE rolname = current_user;

  IF EXISTS (
    SELECT 1
      FROM pg_catalog.pg_class AS c
      JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname IN (
         'instagram_account_credentials', 'instagram_reels',
         'instagram_reel_automations', 'instagram_comment_events'
       )
       AND (c.relowner <> v_owner_oid OR c.relforcerowsecurity)
  ) THEN
    RAISE EXCEPTION
      'Migration role must own Instagram tables and FORCE ROW LEVEL SECURITY must be off';
  END IF;
END;
$$;

CREATE FUNCTION public.create_default_instagram_reel_automation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  INSERT INTO public.instagram_reel_automations (reel_id)
  VALUES (NEW.id)
  ON CONFLICT (reel_id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_default_instagram_reel_automation()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER instagram_reel_create_default_automation
AFTER INSERT ON public.instagram_reels
FOR EACH ROW
EXECUTE FUNCTION public.create_default_instagram_reel_automation();

ALTER TABLE public.instagram_account_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_reels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_reel_automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_comment_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY instagram_credentials_service_role
  ON public.instagram_account_credentials
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY instagram_reels_admin_select
  ON public.instagram_reels
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY instagram_reels_service_role
  ON public.instagram_reels
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY instagram_reel_automations_admin_select
  ON public.instagram_reel_automations
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY instagram_reel_automations_admin_insert
  ON public.instagram_reel_automations
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY instagram_reel_automations_admin_update
  ON public.instagram_reel_automations
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY instagram_reel_automations_service_role
  ON public.instagram_reel_automations
  FOR SELECT TO service_role USING (true);
CREATE POLICY instagram_comment_events_admin_select
  ON public.instagram_comment_events
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY instagram_comment_events_service_role
  ON public.instagram_comment_events
  FOR SELECT TO service_role USING (true);

CREATE FUNCTION public.approve_instagram_comment_event(
  p_event_id uuid,
  p_decision text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_updated integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator approval is required'
      USING ERRCODE = '42501';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  UPDATE public.instagram_comment_events AS e
     SET approval_status = p_decision,
         reviewed_by = auth.uid(),
         reviewed_at = pg_catalog.clock_timestamp(),
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = p_event_id
     AND e.approval_mode = 'manual'
     AND e.approval_status = 'pending'
     AND e.event_status = 'pending'
     AND e.claim_attempts = 0;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;
REVOKE ALL ON FUNCTION public.approve_instagram_comment_event(uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.approve_instagram_comment_event(uuid, text)
  TO authenticated;

CREATE FUNCTION public.claim_instagram_comment_event(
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
AS $$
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

  UPDATE public.instagram_comment_events AS e
     SET event_status = 'needs_review',
         public_reply_status = CASE WHEN e.public_reply_status = 'sending'
           THEN 'unknown' ELSE e.public_reply_status END,
         private_reply_status = CASE WHEN e.private_reply_status = 'sending'
           THEN 'unknown' ELSE e.private_reply_status END,
         resource_delivery_status = CASE WHEN e.resource_delivery_status = 'sending'
           THEN 'unknown' ELSE e.resource_delivery_status END,
         claim_token = NULL,
         lease_expires_at = NULL,
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = v_event_id
     AND e.event_status = 'processing'
     AND e.lease_expires_at <= pg_catalog.clock_timestamp()
     AND (e.public_reply_status = 'sending'
       OR e.private_reply_status = 'sending'
       OR e.resource_delivery_status = 'sending');

  v_claim_token := pg_catalog.gen_random_uuid();
  UPDATE public.instagram_comment_events AS e
     SET event_status = 'processing',
         claim_token = v_claim_token,
         lease_expires_at = pg_catalog.clock_timestamp()
           + pg_catalog.make_interval(secs => p_lease_seconds),
         claim_attempts = e.claim_attempts + 1,
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = v_event_id
     AND (e.event_status IN ('pending', 'retryable')
       OR (e.event_status = 'processing'
           AND e.lease_expires_at <= pg_catalog.clock_timestamp()))
     AND e.public_reply_status NOT IN ('sending', 'unknown')
     AND e.private_reply_status NOT IN ('sending', 'unknown')
     AND e.resource_delivery_status NOT IN ('sending', 'unknown')
     AND EXISTS (
       SELECT 1 FROM public.instagram_reel_automations AS a
        WHERE a.id = e.automation_id
          AND a.reel_id = e.reel_id
          AND a.enabled
          AND a.configuration_status = 'active'
          AND a.approval_mode = e.approval_mode
     )
     AND EXISTS (
       SELECT 1 FROM public.social_accounts AS sa
        WHERE sa.id = e.social_account_id
          AND sa.provider = 'instagram'
          AND sa.enabled = true
     )
     AND ((e.approval_mode = 'automatic' AND e.approval_status = 'not_required')
       OR (e.approval_mode = 'manual' AND e.approval_status = 'approved'))
  RETURNING e.id INTO v_event_id;

  IF v_event_id IS NULL THEN
    RETURN QUERY
      SELECT e.id, NULL::uuid, false
        FROM public.instagram_comment_events AS e
       WHERE e.social_account_id = p_social_account_id
         AND e.instagram_comment_id = btrim(p_instagram_comment_id)
         AND e.reel_id = p_reel_id
         AND e.automation_id = p_automation_id;
    RETURN;
  END IF;
  RETURN QUERY SELECT v_event_id, v_claim_token, true;
END;
$$;

CREATE FUNCTION public.mark_instagram_reply_sending(
  p_event_id uuid, p_claim_token uuid, p_channel text
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_updated integer;
BEGIN
  IF p_channel = 'public' THEN
    UPDATE public.instagram_comment_events AS e
       SET public_reply_status = 'sending',
           public_reply_updated_at = pg_catalog.clock_timestamp(),
           updated_at = pg_catalog.clock_timestamp()
     WHERE e.id = p_event_id AND e.claim_token = p_claim_token
       AND e.event_status = 'processing'
       AND e.lease_expires_at > pg_catalog.clock_timestamp()
       AND e.public_reply_status IN ('pending', 'failed_no_effect');
  ELSIF p_channel = 'private' THEN
    UPDATE public.instagram_comment_events AS e
       SET private_reply_status = 'sending',
           private_reply_updated_at = pg_catalog.clock_timestamp(),
           updated_at = pg_catalog.clock_timestamp()
     WHERE e.id = p_event_id AND e.claim_token = p_claim_token
       AND e.event_status = 'processing'
       AND e.lease_expires_at > pg_catalog.clock_timestamp()
       AND e.private_reply_status IN ('pending', 'failed_no_effect');
  ELSE
    RAISE EXCEPTION 'Channel must be public or private';
  END IF;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

CREATE FUNCTION public.record_instagram_reply_outcome(
  p_event_id uuid, p_claim_token uuid, p_channel text, p_outcome text,
  p_external_id text DEFAULT NULL, p_error_code text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_updated integer;
BEGIN
  IF p_outcome NOT IN ('sent', 'failed_no_effect') THEN
    RAISE EXCEPTION 'Outcome must be sent or failed_no_effect';
  END IF;
  IF p_channel = 'public' THEN
    UPDATE public.instagram_comment_events AS e
       SET public_reply_status = p_outcome,
           public_reply_external_id = CASE WHEN p_outcome = 'sent'
             THEN p_external_id ELSE NULL END,
           public_reply_error_code = CASE WHEN p_outcome = 'failed_no_effect'
             THEN p_error_code ELSE NULL END,
           public_reply_updated_at = pg_catalog.clock_timestamp(),
           updated_at = pg_catalog.clock_timestamp()
     WHERE e.id = p_event_id AND e.claim_token = p_claim_token
       AND e.event_status = 'processing'
       AND e.lease_expires_at > pg_catalog.clock_timestamp()
       AND e.public_reply_status = 'sending';
  ELSIF p_channel = 'private' THEN
    UPDATE public.instagram_comment_events AS e
       SET private_reply_status = p_outcome,
           private_reply_external_id = CASE WHEN p_outcome = 'sent'
             THEN p_external_id ELSE NULL END,
           private_reply_error_code = CASE WHEN p_outcome = 'failed_no_effect'
             THEN p_error_code ELSE NULL END,
           private_reply_updated_at = pg_catalog.clock_timestamp(),
           updated_at = pg_catalog.clock_timestamp()
     WHERE e.id = p_event_id AND e.claim_token = p_claim_token
       AND e.event_status = 'processing'
       AND e.lease_expires_at > pg_catalog.clock_timestamp()
       AND e.private_reply_status = 'sending';
  ELSE
    RAISE EXCEPTION 'Channel must be public or private';
  END IF;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

CREATE FUNCTION public.mark_instagram_resource_sending(
  p_event_id uuid, p_claim_token uuid
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_updated integer;
BEGIN
  UPDATE public.instagram_comment_events AS e
     SET resource_delivery_status = 'sending',
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = p_event_id AND e.claim_token = p_claim_token
     AND e.event_status = 'processing'
     AND e.lease_expires_at > pg_catalog.clock_timestamp()
     AND e.resource_delivery_status IN ('pending', 'failed_no_effect');
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

CREATE FUNCTION public.record_instagram_resource_outcome(
  p_event_id uuid, p_claim_token uuid, p_outcome text
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_updated integer;
BEGIN
  IF p_outcome NOT IN ('sent', 'failed_no_effect') THEN
    RAISE EXCEPTION 'Outcome must be sent or failed_no_effect';
  END IF;
  UPDATE public.instagram_comment_events AS e
     SET resource_delivery_status = p_outcome,
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = p_event_id AND e.claim_token = p_claim_token
     AND e.event_status = 'processing'
     AND e.lease_expires_at > pg_catalog.clock_timestamp()
     AND e.resource_delivery_status = 'sending';
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

CREATE FUNCTION public.finish_instagram_comment_event(
  p_event_id uuid, p_claim_token uuid, p_final_status text
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_updated integer;
BEGIN
  IF p_final_status NOT IN ('completed', 'retryable') THEN
    RAISE EXCEPTION 'Final status must be completed or retryable';
  END IF;
  UPDATE public.instagram_comment_events AS e
     SET event_status = p_final_status,
         claim_token = NULL,
         lease_expires_at = NULL,
         updated_at = pg_catalog.clock_timestamp()
   WHERE e.id = p_event_id AND e.claim_token = p_claim_token
     AND e.event_status = 'processing'
     AND e.lease_expires_at > pg_catalog.clock_timestamp()
     AND e.public_reply_status NOT IN ('pending', 'sending', 'unknown')
     AND e.private_reply_status NOT IN ('pending', 'sending', 'unknown')
     AND e.resource_delivery_status NOT IN ('pending', 'sending', 'unknown')
     AND (
       (p_final_status = 'completed'
        AND e.public_reply_status IN ('sent', 'not_required')
        AND e.private_reply_status IN ('sent', 'not_required')
        AND e.resource_delivery_status IN ('sent', 'not_required'))
       OR
       (p_final_status = 'retryable'
        AND (e.public_reply_status = 'failed_no_effect'
          OR e.private_reply_status = 'failed_no_effect'
          OR e.resource_delivery_status = 'failed_no_effect'))
     );
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_instagram_comment_event(
  uuid, uuid, uuid, text, text, text, text, timestamptz, integer
) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.mark_instagram_reply_sending(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.record_instagram_reply_outcome(
  uuid, uuid, text, text, text, text
) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.mark_instagram_resource_sending(uuid, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.record_instagram_resource_outcome(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.finish_instagram_comment_event(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.claim_instagram_comment_event(
  uuid, uuid, uuid, text, text, text, text, timestamptz, integer
) TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_instagram_reply_sending(uuid, uuid, text)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.record_instagram_reply_outcome(
  uuid, uuid, text, text, text, text
) TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_instagram_resource_sending(uuid, uuid)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.record_instagram_resource_outcome(uuid, uuid, text)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_instagram_comment_event(uuid, uuid, text)
  TO service_role;

REVOKE ALL ON public.instagram_account_credentials
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public.instagram_reels
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public.instagram_reel_automations
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public.instagram_comment_events
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON public.instagram_reels TO authenticated, service_role;
GRANT INSERT, UPDATE ON public.instagram_reels TO service_role;
GRANT SELECT, INSERT, UPDATE
  ON public.instagram_reel_automations TO authenticated;
GRANT SELECT ON public.instagram_reel_automations TO service_role;
GRANT SELECT ON public.instagram_comment_events TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.instagram_account_credentials TO service_role;

COMMIT;
