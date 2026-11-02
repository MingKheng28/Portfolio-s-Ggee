-- Supports the per-admin upload-intent rate-limit query.
-- This is a follow-up to the arts schema migration already recorded as 20261102112828.
BEGIN;

-- Environment credential sessions do not have Supabase Auth UUIDs. Keep a durable,
-- server-authenticated actor label for upload and rights approval audit records.
ALTER TABLE public.media_upload_intents
  ADD COLUMN IF NOT EXISTS created_by_label VARCHAR(200);

ALTER TABLE public.project_artwork_details
  ADD COLUMN IF NOT EXISTS rights_approved_by_label VARCHAR(200);

CREATE INDEX IF NOT EXISTS media_upload_intents_creator_created_idx
  ON public.media_upload_intents (created_by, created_at DESC);

CREATE INDEX IF NOT EXISTS media_upload_intents_actor_created_idx
  ON public.media_upload_intents (created_by_label, created_at DESC);

CREATE OR REPLACE FUNCTION public.portfolio_admin_approve_artwork_rights_with_actor(
  p_project_id UUID,
  p_status TEXT,
  p_note TEXT,
  p_admin_user_id UUID,
  p_admin_label TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_details project_artwork_details%ROWTYPE;
BEGIN
  IF p_status NOT IN ('approved', 'unverified') THEN
    RAISE EXCEPTION 'RIGHTS_STATUS_INVALID' USING ERRCODE = '22023';
  END IF;
  IF p_status = 'approved' AND NULLIF(trim(p_admin_label), '') IS NULL THEN
    RAISE EXCEPTION 'ADMIN_ACTOR_REQUIRED' USING ERRCODE = '23514';
  END IF;
  IF p_status = 'unverified' AND EXISTS (
    SELECT 1 FROM projects WHERE id = p_project_id AND status = 'published'
  ) THEN RAISE EXCEPTION 'UNPUBLISH_BEFORE_REVOKING_RIGHTS' USING ERRCODE = '23514'; END IF;

  UPDATE project_artwork_details SET
    rights_status = p_status,
    rights_note = p_note,
    rights_approved_by = CASE WHEN p_status = 'approved' THEN p_admin_user_id ELSE NULL END,
    rights_approved_by_label = CASE WHEN p_status = 'approved' THEN trim(p_admin_label) ELSE NULL END,
    rights_approved_at = CASE WHEN p_status = 'approved' THEN now() ELSE NULL END,
    updated_at = now()
  WHERE project_id = p_project_id RETURNING * INTO v_details;
  IF NOT FOUND THEN RAISE EXCEPTION 'ARTWORK_DETAILS_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  RETURN jsonb_build_object(
    'rightsStatus', v_details.rights_status,
    'rightsNote', v_details.rights_note,
    'rightsApprovedBy', v_details.rights_approved_by,
    'rightsApprovedByLabel', v_details.rights_approved_by_label,
    'rightsApprovedAt', v_details.rights_approved_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.portfolio_admin_approve_artwork_rights_with_actor(UUID, TEXT, TEXT, UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portfolio_admin_approve_artwork_rights_with_actor(UUID, TEXT, TEXT, UUID, TEXT)
  TO service_role;

COMMIT;
