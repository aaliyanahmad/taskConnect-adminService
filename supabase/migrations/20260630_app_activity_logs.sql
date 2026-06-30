-- Paginated platform activity feed used by the admin App Logs page.
CREATE OR REPLACE FUNCTION public.get_admin_app_activity(
  p_search text DEFAULT NULL,
  p_event_type text DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  event_type text,
  event_id uuid,
  title text,
  subtitle text,
  created_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();

  RETURN QUERY
  WITH events AS (
    SELECT 'new_user'::text AS event_type, p.id AS event_id,
      COALESCE(p.full_name, 'Unnamed user')::text AS title,
      p.role::text AS subtitle, p.created_at
    FROM profiles p

    UNION ALL

    SELECT 'new_task'::text, t.id, t.title::text, t.status::text, t.created_at
    FROM tasks t

    UNION ALL

    SELECT 'kyc_submitted'::text, d.id, d.full_name_cnic::text,
      'pending'::text, d.submitted_at
    FROM user_documents d

    UNION ALL

    SELECT 'withdrawal_requested'::text, w.id, w.amount::text,
      w.status::text, w.created_at
    FROM withdrawal_requests w

    UNION ALL

    SELECT 'support_ticket'::text, s.id, s.subject::text,
      s.status::text, s.created_at
    FROM support_tickets s

    UNION ALL

    SELECT 'task_reported'::text, r.id, r.reason::text,
      r.status::text, r.created_at
    FROM task_reports r
  ), filtered AS (
    SELECT e.*
    FROM events e
    WHERE (p_event_type IS NULL OR e.event_type = p_event_type)
      AND (
        p_search IS NULL
        OR e.title ILIKE '%' || p_search || '%'
        OR e.subtitle ILIKE '%' || p_search || '%'
        OR e.event_type ILIKE '%' || p_search || '%'
      )
  )
  SELECT f.event_type, f.event_id, f.title, f.subtitle, f.created_at,
    count(*) OVER() AS total_count
  FROM filtered f
  ORDER BY f.created_at DESC
  LIMIT GREATEST(1, LEAST(p_limit, 100))
  OFFSET GREATEST(p_offset, 0);
END;
$$;

