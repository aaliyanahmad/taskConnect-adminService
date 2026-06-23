-- ============================================================
-- Phase 7: Reviews & Ratings + Phase 8: Messaging Oversight
-- ============================================================

-- 1. Reviews list
CREATE OR REPLACE FUNCTION public.get_admin_reviews_list(
  p_search text DEFAULT NULL,
  p_is_flagged boolean DEFAULT NULL,
  p_reviewer_role text DEFAULT NULL,
  p_min_rating int DEFAULT NULL,
  p_max_rating int DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, task_id uuid, task_title text,
  reviewer_id uuid, reviewer_name text, reviewer_image text,
  reviewee_id uuid, reviewee_name text, reviewee_image text,
  reviewer_role text, rating int, comment text,
  is_public boolean, is_flagged boolean,
  flagged_reason text, created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM reviews r
  JOIN tasks t ON t.id = r.task_id
  JOIN profiles rr ON rr.id = r.reviewer_id
  JOIN profiles re ON re.id = r.reviewee_id
  WHERE r.deleted_at IS NULL
    AND (p_search IS NULL OR r.comment ILIKE '%'||p_search||'%' OR rr.full_name ILIKE '%'||p_search||'%' OR re.full_name ILIKE '%'||p_search||'%')
    AND (p_is_flagged IS NULL OR r.is_flagged = p_is_flagged)
    AND (p_reviewer_role IS NULL OR r.reviewer_role::text = p_reviewer_role)
    AND (p_min_rating IS NULL OR r.rating >= p_min_rating)
    AND (p_max_rating IS NULL OR r.rating <= p_max_rating);

  RETURN QUERY
  SELECT r.id, r.task_id, t.title,
    r.reviewer_id, rr.full_name, rr.profile_image,
    r.reviewee_id, re.full_name, re.profile_image,
    r.reviewer_role::text, r.rating, r.comment,
    r.is_public, r.is_flagged,
    r.flagged_reason, r.created_at, v_total
  FROM reviews r
  JOIN tasks t ON t.id = r.task_id
  JOIN profiles rr ON rr.id = r.reviewer_id
  JOIN profiles re ON re.id = r.reviewee_id
  WHERE r.deleted_at IS NULL
    AND (p_search IS NULL OR r.comment ILIKE '%'||p_search||'%' OR rr.full_name ILIKE '%'||p_search||'%' OR re.full_name ILIKE '%'||p_search||'%')
    AND (p_is_flagged IS NULL OR r.is_flagged = p_is_flagged)
    AND (p_reviewer_role IS NULL OR r.reviewer_role::text = p_reviewer_role)
    AND (p_min_rating IS NULL OR r.rating >= p_min_rating)
    AND (p_max_rating IS NULL OR r.rating <= p_max_rating)
  ORDER BY r.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 2. Toggle review public
CREATE OR REPLACE FUNCTION public.admin_toggle_review_public(
  p_review_id uuid, p_public boolean
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();
  UPDATE reviews SET is_public = p_public, updated_at = now() WHERE id = p_review_id;
  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
  VALUES(v_admin_id, 'toggle_review_public', 'reviews', p_review_id, jsonb_build_object('is_public', p_public));
END; $$;

-- 3. Soft-delete review
CREATE OR REPLACE FUNCTION public.admin_soft_delete_review(p_review_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();
  UPDATE reviews SET deleted_at = now(), is_public = false WHERE id = p_review_id;
  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id)
  VALUES(v_admin_id, 'soft_delete_review', 'reviews', p_review_id);
END; $$;

-- 4. Low-rated users (avg < threshold, min N reviews received)
CREATE OR REPLACE FUNCTION public.get_admin_low_rated_users(
  p_max_rating numeric DEFAULT 2.5,
  p_min_reviews int DEFAULT 3,
  p_limit int DEFAULT 20
)
RETURNS TABLE(
  user_id uuid, full_name text, profile_image text, role text,
  avg_rating numeric, total_reviews int, account_status text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT p.id, p.full_name, p.profile_image, p.role,
    p.avg_rating, p.total_reviews, p.account_status::text
  FROM profiles p
  WHERE p.avg_rating > 0 AND p.avg_rating <= p_max_rating
    AND p.total_reviews >= p_min_reviews
  ORDER BY p.avg_rating ASC, p.total_reviews DESC
  LIMIT p_limit;
END; $$;

-- ============================================================
-- Phase 8: Messaging
-- ============================================================

-- 5. Conversations list
CREATE OR REPLACE FUNCTION public.get_admin_conversations(
  p_search text DEFAULT NULL,
  p_flagged_only boolean DEFAULT false,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, task_id uuid, task_title text,
  client_id uuid, client_name text,
  tasker_id uuid, tasker_name text,
  last_message_at timestamptz, last_message_preview text,
  client_unread int, tasker_unread int,
  is_flagged boolean, flag_note text,
  created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM conversations cv
  JOIN tasks t ON t.id = cv.task_id
  JOIN profiles cp ON cp.id = cv.client_id
  JOIN profiles tp ON tp.id = cv.tasker_id
  LEFT JOIN conversation_flags cf ON cf.conversation_id = cv.id AND cf.is_resolved = false
  WHERE (p_search IS NULL OR cp.full_name ILIKE '%'||p_search||'%' OR tp.full_name ILIKE '%'||p_search||'%' OR t.title ILIKE '%'||p_search||'%')
    AND (NOT p_flagged_only OR cf.id IS NOT NULL);

  RETURN QUERY
  SELECT cv.id, cv.task_id, t.title,
    cv.client_id, cp.full_name,
    cv.tasker_id, tp.full_name,
    cv.last_message_at, cv.last_message_preview,
    cv.client_unread_count, cv.tasker_unread_count,
    (cf.id IS NOT NULL), cf.note,
    cv.created_at, v_total
  FROM conversations cv
  JOIN tasks t ON t.id = cv.task_id
  JOIN profiles cp ON cp.id = cv.client_id
  JOIN profiles tp ON tp.id = cv.tasker_id
  LEFT JOIN LATERAL (
    SELECT cfl.id, cfl.note FROM conversation_flags cfl
    WHERE cfl.conversation_id = cv.id AND cfl.is_resolved = false
    ORDER BY cfl.created_at DESC LIMIT 1
  ) cf ON true
  WHERE (p_search IS NULL OR cp.full_name ILIKE '%'||p_search||'%' OR tp.full_name ILIKE '%'||p_search||'%' OR t.title ILIKE '%'||p_search||'%')
    AND (NOT p_flagged_only OR cf.id IS NOT NULL)
  ORDER BY cv.last_message_at DESC NULLS LAST
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 6. Conversation messages (read-only thread)
CREATE OR REPLACE FUNCTION public.get_admin_conversation_messages(
  p_conversation_id uuid, p_limit int DEFAULT 200, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, sender_id uuid, sender_name text, sender_image text,
  content text, message_type text, media_url text,
  is_read boolean, created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total FROM messages WHERE conversation_id = p_conversation_id AND is_deleted = false;

  RETURN QUERY
  SELECT m.id, m.sender_id, p.full_name, p.profile_image,
    m.content, m.message_type::text, m.media_url,
    m.is_read, m.created_at, v_total
  FROM messages m
  JOIN profiles p ON p.id = m.sender_id
  WHERE m.conversation_id = p_conversation_id AND m.is_deleted = false
  ORDER BY m.created_at ASC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 7. Flag/unflag conversation
CREATE OR REPLACE FUNCTION public.admin_flag_conversation(
  p_conversation_id uuid, p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  INSERT INTO conversation_flags(conversation_id, flagged_by, note)
  VALUES(p_conversation_id, v_admin_id, p_note);

  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, notes)
  VALUES(v_admin_id, 'flag_conversation', 'conversations', p_conversation_id, p_note);
END; $$;

-- 8. Resolve conversation flag
CREATE OR REPLACE FUNCTION public.admin_resolve_conversation_flag(p_flag_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  UPDATE conversation_flags SET is_resolved = true, resolved_by = v_admin_id, resolved_at = now()
  WHERE id = p_flag_id;

  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id)
  VALUES(v_admin_id, 'resolve_conversation_flag', 'conversation_flags', p_flag_id);
END; $$;
