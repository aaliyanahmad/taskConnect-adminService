-- Allows an admin to explicitly correct a user's verification state outside
-- the normal approve/reject queue workflow.
CREATE OR REPLACE FUNCTION public.admin_update_verification_status(
  p_user_id uuid,
  p_status text,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_before text;
BEGIN
  PERFORM require_admin();

  IF p_status NOT IN ('unverified', 'pending', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid verification status: %', p_status;
  END IF;

  IF p_status = 'rejected' AND NULLIF(trim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  SELECT p.v_status::text INTO v_before
  FROM profiles p
  WHERE p.id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  SELECT au.id INTO v_admin_id
  FROM admin_users au
  WHERE au.auth_user_id = auth.uid();

  UPDATE profiles
  SET v_status = p_status::verification_status,
      is_verified = (p_status = 'approved'),
      updated_at = now()
  WHERE id = p_user_id;

  UPDATE user_documents
  SET rejection_reason = CASE WHEN p_status = 'rejected' THEN trim(p_reason) ELSE NULL END,
      updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO admin_audit_log(
    admin_id, action, target_table, target_id, before_data, after_data, notes
  ) VALUES (
    v_admin_id,
    'update_verification_status',
    'profiles',
    p_user_id,
    jsonb_build_object('v_status', v_before),
    jsonb_build_object('v_status', p_status),
    NULLIF(trim(p_reason), '')
  );
END;
$$;

