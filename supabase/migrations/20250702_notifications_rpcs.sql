-- ============================================================
-- Phase 9: Notifications
-- ============================================================

-- 1. Notifications log (platform-wide, paginated)
CREATE OR REPLACE FUNCTION public.get_admin_notifications_log(
  p_search text DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_is_read boolean DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, user_id uuid, user_name text,
  type text, title text, body text,
  deep_link text, is_read boolean,
  sent_at timestamptz, created_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE n.is_deleted = false
    AND (p_type IS NULL OR n.type::text = p_type)
    AND (p_is_read IS NULL OR n.is_read = p_is_read)
    AND (p_search IS NULL OR n.title ILIKE '%'||p_search||'%' OR n.body ILIKE '%'||p_search||'%' OR p.full_name ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT n.id, n.user_id, p.full_name,
    n.type::text, n.title, n.body,
    n.deep_link, n.is_read,
    n.sent_at, n.created_at, v_total
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE n.is_deleted = false
    AND (p_type IS NULL OR n.type::text = p_type)
    AND (p_is_read IS NULL OR n.is_read = p_is_read)
    AND (p_search IS NULL OR n.title ILIKE '%'||p_search||'%' OR n.body ILIKE '%'||p_search||'%' OR p.full_name ILIKE '%'||p_search||'%')
  ORDER BY n.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 2. Notification type counts (for stat cards)
CREATE OR REPLACE FUNCTION public.get_admin_notification_stats()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  PERFORM require_admin();
  SELECT jsonb_build_object(
    'total',    (SELECT count(*) FROM notifications WHERE is_deleted = false),
    'unread',   (SELECT count(*) FROM notifications WHERE is_deleted = false AND is_read = false),
    'system',   (SELECT count(*) FROM notifications WHERE is_deleted = false AND type::text = 'system'),
    'today',    (SELECT count(*) FROM notifications WHERE is_deleted = false AND created_at >= CURRENT_DATE)
  ) INTO result;
  RETURN result;
END; $$;

-- 3. Search users for the recipient picker
CREATE OR REPLACE FUNCTION public.get_admin_user_search(
  p_search text, p_limit int DEFAULT 10
)
RETURNS TABLE(id uuid, full_name text, role text, profile_image text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT p.id, p.full_name, p.role, p.profile_image
  FROM profiles p
  WHERE p.full_name ILIKE '%'||p_search||'%'
  ORDER BY p.full_name
  LIMIT p_limit;
END; $$;
