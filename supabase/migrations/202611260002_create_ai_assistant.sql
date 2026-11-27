
-- 1. AI settings
CREATE TABLE IF NOT EXISTS public.ai_settings (
    id boolean PRIMARY KEY DEFAULT true CHECK (id),
    assistant_enabled boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.ai_settings (id, assistant_enabled)
VALUES (true, false)
ON CONFLICT (id) DO NOTHING;

-- 2. AI conversations
CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    needs_human boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. AI messages
CREATE TABLE IF NOT EXISTS public.ai_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id uuid NOT NULL
        REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('user', 'assistant')),
    content text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. AI rate limits
CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
    request_key text PRIMARY KEY,
    window_start timestamptz NOT NULL,
    request_count integer NOT NULL CHECK (request_count > 0)
);

-- 5. Indexes
CREATE INDEX IF NOT EXISTS ai_conversations_user_created_idx
    ON public.ai_conversations(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS ai_messages_conversation_idx
    ON public.ai_messages(conversation_id, created_at);

-- 6. Enable RLS
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

-- 7. AI settings policies
DROP POLICY IF EXISTS "Admins can manage AI settings"
    ON public.ai_settings;

CREATE POLICY "Admins can manage AI settings"
    ON public.ai_settings
    FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 8. Conversation policies
DROP POLICY IF EXISTS "Users can read own AI conversations"
    ON public.ai_conversations;

CREATE POLICY "Users can read own AI conversations"
    ON public.ai_conversations
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage AI conversations"
    ON public.ai_conversations;

CREATE POLICY "Admins can manage AI conversations"
    ON public.ai_conversations
    FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 9. Message policies
DROP POLICY IF EXISTS "Users can read own AI messages"
    ON public.ai_messages;

CREATE POLICY "Users can read own AI messages"
    ON public.ai_messages
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.ai_conversations
            WHERE public.ai_conversations.id = ai_messages.conversation_id
              AND (
                  public.ai_conversations.user_id = auth.uid()
                  OR public.is_admin()
              )
        )
    );

DROP POLICY IF EXISTS "Admins can manage AI messages"
    ON public.ai_messages;

CREATE POLICY "Admins can manage AI messages"
    ON public.ai_messages
    FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 10. Rate limit function
CREATE OR REPLACE FUNCTION public.consume_ai_rate_limit(
    p_request_key text,
    p_max_requests integer DEFAULT 10,
    p_window_seconds integer DEFAULT 60
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_window timestamptz;
    resulting_count integer;
BEGIN
    IF p_request_key IS NULL
       OR p_request_key = ''
       OR p_max_requests < 1
       OR p_window_seconds < 1 THEN
        RETURN false;
    END IF;

    current_window := to_timestamp(
        floor(extract(epoch FROM now()) / p_window_seconds)
        * p_window_seconds
    );

    INSERT INTO public.ai_rate_limits (
        request_key,
        window_start,
        request_count
    )
    VALUES (p_request_key, current_window, 1)
    ON CONFLICT (request_key) DO UPDATE
        SET window_start = EXCLUDED.window_start,
            request_count = CASE
                WHEN public.ai_rate_limits.window_start < EXCLUDED.window_start
                    THEN 1
                ELSE public.ai_rate_limits.request_count + 1
            END
        WHERE public.ai_rate_limits.window_start < EXCLUDED.window_start
           OR public.ai_rate_limits.request_count < p_max_requests
    RETURNING request_count INTO resulting_count;

    RETURN FOUND;
END;
$$;

-- 11. Function permissions
REVOKE ALL ON FUNCTION
    public.consume_ai_rate_limit(text, integer, integer)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.consume_ai_rate_limit(text, integer, integer)
    TO service_role;

-- 12. Rate limit policy
DROP POLICY IF EXISTS "Service role manages AI rate limits"
    ON public.ai_rate_limits;

CREATE POLICY "Service role manages AI rate limits"
    ON public.ai_rate_limits
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);
