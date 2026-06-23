-- ============================================================
-- Phase 5: Offers & Bidding RPCs
-- ============================================================

-- 1. Offers list (paginated, filtered, with task+tasker info)
CREATE OR REPLACE FUNCTION public.get_admin_offers_list(
  p_search text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, task_id uuid, task_title text, task_budget numeric,
  tasker_id uuid, tasker_name text, tasker_image text,
  offer_amount numeric, status text, message text,
  created_at timestamptz, responded_at timestamptz, expires_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM task_offers o
  JOIN tasks t ON t.id = o.task_id
  JOIN profiles tp ON tp.id = o.tasker_id
  WHERE (p_status IS NULL OR o.status::text = p_status)
    AND (p_search IS NULL OR t.title ILIKE '%'||p_search||'%' OR tp.full_name ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT o.id, o.task_id, t.title, t.budget_amount,
    o.tasker_id, tp.full_name, tp.profile_image,
    o.offer_amount, o.status::text, o.message,
    o.created_at, o.responded_at, o.expires_at,
    v_total
  FROM task_offers o
  JOIN tasks t ON t.id = o.task_id
  JOIN profiles tp ON tp.id = o.tasker_id
  WHERE (p_status IS NULL OR o.status::text = p_status)
    AND (p_search IS NULL OR t.title ILIKE '%'||p_search||'%' OR tp.full_name ILIKE '%'||p_search||'%')
  ORDER BY o.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 2. Offer stats (aggregate insights)
CREATE OR REPLACE FUNCTION public.get_admin_offer_stats()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  PERFORM require_admin();

  SELECT jsonb_build_object(
    'total_offers',        (SELECT count(*) FROM task_offers),
    'pending_offers',      (SELECT count(*) FROM task_offers WHERE status = 'pending'),
    'accepted_offers',     (SELECT count(*) FROM task_offers WHERE status = 'accepted'),
    'rejected_offers',     (SELECT count(*) FROM task_offers WHERE status = 'rejected'),
    'expiring_soon',       (SELECT count(*) FROM task_offers WHERE status = 'pending' AND expires_at IS NOT NULL AND expires_at < now() + interval '24 hours' AND expires_at > now()),
    'avg_offer_amount',    (SELECT COALESCE(round(avg(offer_amount), 0), 0) FROM task_offers),
    'avg_budget_ratio',    (SELECT COALESCE(round(avg(
                              CASE WHEN t.budget_amount > 0 THEN (o.offer_amount / t.budget_amount) * 100 ELSE NULL END
                            ), 1), 0)
                            FROM task_offers o JOIN tasks t ON t.id = o.task_id),
    'acceptance_rate',     (SELECT CASE WHEN count(*) > 0
                              THEN round(count(*) FILTER (WHERE status = 'accepted')::numeric / count(*) * 100, 1)
                              ELSE 0 END
                            FROM task_offers)
  ) INTO result;

  RETURN result;
END; $$;
