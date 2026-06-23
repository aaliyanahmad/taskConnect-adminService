-- Fix verification queue to support "all" and "unverified" statuses
CREATE OR REPLACE FUNCTION public.get_verification_queue(
  p_status text DEFAULT 'pending',
  p_search text DEFAULT NULL,
  p_limit int DEFAULT 100,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  doc_id uuid, user_id uuid, full_name text, profile_image text,
  full_name_cnic text, cnic_number text, issue_date date, expiry_date date,
  cnic_front_url text, cnic_back_url text, face_selfie_url text,
  rejection_reason text, v_status text, submitted_at timestamptz,
  cnic_duplicate boolean, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  -- For "unverified" users who haven't submitted docs, we still want to show them
  -- For "all" we show everything
  -- For specific statuses we filter by v_status

  IF p_status = 'unverified' THEN
    -- Show profiles that are unverified (may or may not have docs)
    SELECT count(*) INTO v_total
    FROM profiles p
    LEFT JOIN user_documents ud ON ud.user_id = p.id
    WHERE p.v_status::text = 'unverified'
      AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR p.phone ILIKE '%'||p_search||'%');

    RETURN QUERY
    SELECT ud.id, p.id, p.full_name, p.profile_image,
      ud.full_name_cnic, ud.cnic_number, ud.issue_date, ud.expiry_date,
      ud.cnic_front_url, ud.cnic_back_url, ud.face_selfie_url,
      ud.rejection_reason, p.v_status::text, COALESCE(ud.submitted_at, p.created_at),
      false,
      v_total
    FROM profiles p
    LEFT JOIN user_documents ud ON ud.user_id = p.id
    WHERE p.v_status::text = 'unverified'
      AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR p.phone ILIKE '%'||p_search||'%')
    ORDER BY p.created_at DESC
    LIMIT p_limit OFFSET p_offset;

  ELSIF p_status = 'all' THEN
    SELECT count(*) INTO v_total
    FROM user_documents ud
    JOIN profiles p ON p.id = ud.user_id
    WHERE p_search IS NULL OR ud.full_name_cnic ILIKE '%'||p_search||'%' OR ud.cnic_number ILIKE '%'||p_search||'%' OR p.full_name ILIKE '%'||p_search||'%';

    RETURN QUERY
    SELECT ud.id, ud.user_id, p.full_name, p.profile_image,
      ud.full_name_cnic, ud.cnic_number, ud.issue_date, ud.expiry_date,
      ud.cnic_front_url, ud.cnic_back_url, ud.face_selfie_url,
      ud.rejection_reason, p.v_status::text, ud.submitted_at,
      EXISTS(SELECT 1 FROM user_documents other
             JOIN profiles op ON op.id = other.user_id
             WHERE other.cnic_number = ud.cnic_number
               AND other.user_id != ud.user_id
               AND op.v_status::text = 'approved'),
      v_total
    FROM user_documents ud
    JOIN profiles p ON p.id = ud.user_id
    WHERE p_search IS NULL OR ud.full_name_cnic ILIKE '%'||p_search||'%' OR ud.cnic_number ILIKE '%'||p_search||'%' OR p.full_name ILIKE '%'||p_search||'%'
    ORDER BY ud.submitted_at DESC
    LIMIT p_limit OFFSET p_offset;

  ELSE
    -- Specific status: pending, approved, rejected
    SELECT count(*) INTO v_total
    FROM user_documents ud
    JOIN profiles p ON p.id = ud.user_id
    WHERE p.v_status::text = p_status
      AND (p_search IS NULL OR ud.full_name_cnic ILIKE '%'||p_search||'%' OR ud.cnic_number ILIKE '%'||p_search||'%' OR p.full_name ILIKE '%'||p_search||'%');

    RETURN QUERY
    SELECT ud.id, ud.user_id, p.full_name, p.profile_image,
      ud.full_name_cnic, ud.cnic_number, ud.issue_date, ud.expiry_date,
      ud.cnic_front_url, ud.cnic_back_url, ud.face_selfie_url,
      ud.rejection_reason, p.v_status::text, ud.submitted_at,
      EXISTS(SELECT 1 FROM user_documents other
             JOIN profiles op ON op.id = other.user_id
             WHERE other.cnic_number = ud.cnic_number
               AND other.user_id != ud.user_id
               AND op.v_status::text = 'approved'),
      v_total
    FROM user_documents ud
    JOIN profiles p ON p.id = ud.user_id
    WHERE p.v_status::text = p_status
      AND (p_search IS NULL OR ud.full_name_cnic ILIKE '%'||p_search||'%' OR ud.cnic_number ILIKE '%'||p_search||'%' OR p.full_name ILIKE '%'||p_search||'%')
    ORDER BY ud.submitted_at ASC
    LIMIT p_limit OFFSET p_offset;
  END IF;
END; $$;
