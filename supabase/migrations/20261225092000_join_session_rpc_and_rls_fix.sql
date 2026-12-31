-- Phase 1 & 2: Safe RLS recursion fix + atomic transactional join RPC
-- Preserves all existing table structures, constraints, and non-recursive policies.

-- 1. Safe SECURITY DEFINER helper to check session participation without RLS recursion.
CREATE OR REPLACE FUNCTION public.is_session_participant(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.photobooth_participants
    WHERE session_id = p_session_id
      AND user_id = auth.uid()
  );
$$;

ALTER FUNCTION public.is_session_participant(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_session_participant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_session_participant(uuid) TO authenticated;

-- Update photobooth_participants SELECT policy to eliminate infinite self-recursion.
DROP POLICY IF EXISTS "Participants can view session members" ON public.photobooth_participants;
CREATE POLICY "Participants can view session members"
  ON public.photobooth_participants
  FOR SELECT
  TO authenticated
  USING (public.is_session_participant(session_id));

-- Update related session and photo SELECT policies to use the non-recursive helper.
DROP POLICY IF EXISTS "Participants can view their sessions" ON public.photobooth_sessions;
CREATE POLICY "Participants can view their sessions"
  ON public.photobooth_sessions
  FOR SELECT
  TO authenticated
  USING (public.is_session_participant(id));

DROP POLICY IF EXISTS "Session participants can view photos" ON public.photobooth_photos;
CREATE POLICY "Session participants can view photos"
  ON public.photobooth_photos
  FOR SELECT
  TO authenticated
  USING (public.is_session_participant(session_id));

-- 2. Atomic transactional RPC for joining a photobooth session as Person B.
CREATE OR REPLACE FUNCTION public.join_photobooth_session(
  p_token_hash text,
  p_display_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_now timestamptz;
  v_clean_hash text;
  v_display_name text;
  v_inv public.photobooth_invitations%ROWTYPE;
  v_session public.photobooth_sessions%ROWTYPE;
  v_existing_user_role text;
  v_existing_partner_id uuid;
  v_participant_id uuid;
  v_updated_rows integer := 0;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'UNAUTHORIZED',
      'message', 'Authentication required'
    );
  END IF;

  v_clean_hash := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_token_hash, '')));
  IF v_clean_hash !~ '^[0-9a-f]{64}$' THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVALID_TOKEN_FORMAT',
      'message', 'Invalid invitation token hash'
    );
  END IF;

  v_display_name := NULLIF(pg_catalog.btrim(COALESCE(p_display_name, '')), '');
  IF v_display_name IS NULL THEN
    v_display_name := 'Person B';
  ELSIF pg_catalog.char_length(v_display_name) > 100 THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVALID_DISPLAY_NAME',
      'message', 'Display name must be 100 characters or fewer'
    );
  END IF;

  -- Lock invitation row to prevent concurrent reuse.
  SELECT *
  INTO v_inv
  FROM public.photobooth_invitations
  WHERE token_hash = v_clean_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVITATION_NOT_FOUND',
      'message', 'Invitation not found'
    );
  END IF;

  IF v_inv.revoked_at IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVITATION_REVOKED',
      'message', 'Invitation has been revoked'
    );
  END IF;

  IF v_inv.used_at IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVITATION_USED',
      'message', 'Invitation has already been used'
    );
  END IF;

  -- Lock session row before evaluating expiration timestamps.
  SELECT *
  INTO v_session
  FROM public.photobooth_sessions
  WHERE id = v_inv.session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'SESSION_NOT_FOUND',
      'message', 'Session not found'
    );
  END IF;

  -- Capture wall-clock time after acquiring both FOR UPDATE locks.
  v_now := pg_catalog.clock_timestamp();

  IF v_inv.expires_at <= v_now THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'INVITATION_EXPIRED',
      'message', 'Invitation has expired'
    );
  END IF;

  IF v_session.created_by = v_user_id THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'SELF_JOIN_FORBIDDEN',
      'message', 'Session creator cannot join as Person B'
    );
  END IF;

  IF v_session.completed_at IS NOT NULL
     OR v_session.status <> 'waiting'
     OR v_session.expires_at <= v_now THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'SESSION_UNAVAILABLE',
      'message', 'Session is no longer available'
    );
  END IF;

  -- Check existing participation in this session.
  SELECT participant_role
  INTO v_existing_user_role
  FROM public.photobooth_participants
  WHERE session_id = v_session.id
    AND user_id = v_user_id
  LIMIT 1;

  IF FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'ALREADY_PARTICIPANT',
      'message', 'User is already registered in this session'
    );
  END IF;

  SELECT id
  INTO v_existing_partner_id
  FROM public.photobooth_participants
  WHERE session_id = v_session.id
    AND participant_role = 'B'
  LIMIT 1;

  IF FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'code', 'PARTNER_SLOT_OCCUPIED',
      'message', 'Partner slot is already occupied'
    );
  END IF;

  -- Register Person B.
  INSERT INTO public.photobooth_participants (
    session_id,
    user_id,
    participant_role,
    display_name
  )
  VALUES (
    v_session.id,
    v_user_id,
    'B',
    v_display_name
  )
  RETURNING id INTO v_participant_id;

  -- Mark invitation as used and verify exactly one row was updated.
  UPDATE public.photobooth_invitations
  SET used_at = v_now
  WHERE id = v_inv.id
    AND used_at IS NULL
    AND revoked_at IS NULL;

  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  IF v_updated_rows <> 1 THEN
    RAISE EXCEPTION 'Invitation update affected % rows (expected 1)', v_updated_rows;
  END IF;

  -- Transition session to in_progress, record partner_name, and verify exactly one row was updated.
  UPDATE public.photobooth_sessions
  SET status = 'in_progress',
      partner_name = v_display_name,
      updated_at = v_now
  WHERE id = v_session.id
    AND status = 'waiting'
    AND completed_at IS NULL;

  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  IF v_updated_rows <> 1 THEN
    RAISE EXCEPTION 'Session update affected % rows (expected 1)', v_updated_rows;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'participant_id', v_participant_id,
    'participant_role', 'B',
    'display_name', v_display_name,
    'status', 'in_progress'
  );
END;
$$;

ALTER FUNCTION public.join_photobooth_session(text, text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.join_photobooth_session(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_photobooth_session(text, text) TO authenticated;
