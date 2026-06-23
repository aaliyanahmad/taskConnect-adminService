-- ============================================================
-- Dashboard RPC functions for TaskConnect Admin Panel (Phase 2)
-- Run via: supabase db push   OR   paste into SQL Editor
-- ============================================================

-- Drop existing functions to avoid parameter name conflicts
DROP FUNCTION IF EXISTS public.get_admin_dashboard_stats(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_task_volume_series(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_user_growth_series(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_top_categories(int);
DROP FUNCTION IF EXISTS public.get_city_distribution(int);
DROP FUNCTION IF EXISTS public.get_recent_admin_activity(int);
DROP FUNCTION IF EXISTS public.require_admin();

-- Helper: verify the calling user is an active admin
CREATE OR REPLACE FUNCTION public.require_admin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE auth_user_id = auth.uid() AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Unauthorized: caller is not an active admin';
  END IF;
END;
$$;

-- ============================================================
-- 1. KPI Stats  (single JSON blob, one round-trip)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to   timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result       jsonb;
  period_len   interval;
  prev_from    timestamptz;
  prev_to      timestamptz;
BEGIN
  PERFORM require_admin();

  period_len := p_date_to - p_date_from;
  prev_from  := p_date_from - period_len;
  prev_to    := p_date_from;

  SELECT jsonb_build_object(
    -- Users
    'total_users',       (SELECT count(*) FROM profiles),
    'new_users_today',   (SELECT count(*) FROM profiles WHERE created_at >= CURRENT_DATE),
    'new_users_period',  (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_date_from AND p_date_to),
    'prev_new_users',    (SELECT count(*) FROM profiles WHERE created_at BETWEEN prev_from AND prev_to),

    -- KYC
    'verified_taskers',  (SELECT count(*) FROM profiles WHERE v_status = 'approved'  AND role IN ('tasker','both')),
    'pending_kyc',       (SELECT count(*) FROM profiles WHERE v_status = 'pending'),

    -- Tasks
    'active_tasks',      (SELECT count(*) FROM tasks WHERE status IN ('open','assigned','in_progress') AND is_active = true),
    'tasks_period',      (SELECT count(*) FROM tasks WHERE created_at BETWEEN p_date_from AND p_date_to),
    'prev_tasks',        (SELECT count(*) FROM tasks WHERE created_at BETWEEN prev_from  AND prev_to),

    -- Task funnel (current totals)
    'tasks_open',        (SELECT count(*) FROM tasks WHERE status = 'open'        AND is_active = true),
    'tasks_assigned',    (SELECT count(*) FROM tasks WHERE status = 'assigned'),
    'tasks_in_progress', (SELECT count(*) FROM tasks WHERE status = 'in_progress'),
    'tasks_completed',   (SELECT count(*) FROM tasks WHERE status = 'completed'),
    'tasks_cancelled',   (SELECT count(*) FROM tasks WHERE status = 'cancelled'),
    'tasks_disputed',    (SELECT count(*) FROM tasks WHERE status = 'disputed'),

    -- Money
    'gmv_period',        (SELECT COALESCE(sum(COALESCE(final_amount, budget_amount)), 0) FROM tasks WHERE status = 'completed' AND completed_at BETWEEN p_date_from AND p_date_to),
    'prev_gmv',          (SELECT COALESCE(sum(COALESCE(final_amount, budget_amount)), 0) FROM tasks WHERE status = 'completed' AND completed_at BETWEEN prev_from  AND prev_to),
    'total_escrowed',    (SELECT COALESCE(sum(escrow_amount), 0) FROM tasks WHERE payment_status = 'HELD'),

    -- Withdrawals
    'pending_withdrawals_count',  (SELECT count(*)             FROM withdrawal_requests WHERE status = 'PENDING'),
    'pending_withdrawals_amount', (SELECT COALESCE(sum(amount), 0) FROM withdrawal_requests WHERE status = 'PENDING'),

    -- Support
    'open_tickets',    (SELECT count(*) FROM support_tickets WHERE status IN ('open','in_progress')),
    'tickets_high',    (SELECT count(*) FROM support_tickets WHERE status IN ('open','in_progress') AND priority = 'high'),
    'tickets_medium',  (SELECT count(*) FROM support_tickets WHERE status IN ('open','in_progress') AND priority = 'medium'),
    'tickets_low',     (SELECT count(*) FROM support_tickets WHERE status IN ('open','in_progress') AND priority = 'low')
  ) INTO result;

  RETURN result;
END;
$$;

-- ============================================================
-- 2. Task Volume Time Series (daily created / completed / cancelled / gmv)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_task_volume_series(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to   timestamptz DEFAULT now()
)
RETURNS TABLE(day date, created bigint, completed bigint, cancelled bigint, gmv numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  WITH days AS (
    SELECT d::date AS day FROM generate_series(p_date_from::date, p_date_to::date, '1 day') d
  ),
  cr AS (
    SELECT created_at::date AS day, count(*) AS cnt
    FROM tasks WHERE created_at BETWEEN p_date_from AND p_date_to GROUP BY 1
  ),
  co AS (
    SELECT completed_at::date AS day, count(*) AS cnt,
           COALESCE(sum(COALESCE(final_amount, budget_amount)), 0) AS amt
    FROM tasks WHERE completed_at BETWEEN p_date_from AND p_date_to AND status = 'completed' GROUP BY 1
  ),
  ca AS (
    SELECT cancelled_at::date AS day, count(*) AS cnt
    FROM tasks WHERE cancelled_at BETWEEN p_date_from AND p_date_to GROUP BY 1
  )
  SELECT
    days.day,
    COALESCE(cr.cnt,  0)::bigint  AS created,
    COALESCE(co.cnt,  0)::bigint  AS completed,
    COALESCE(ca.cnt,  0)::bigint  AS cancelled,
    COALESCE(co.amt,  0)::numeric AS gmv
  FROM days
  LEFT JOIN cr ON cr.day = days.day
  LEFT JOIN co ON co.day = days.day
  LEFT JOIN ca ON ca.day = days.day
  ORDER BY days.day;
END;
$$;

-- ============================================================
-- 3. User Growth Time Series (cumulative + daily new by role)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_growth_series(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to   timestamptz DEFAULT now()
)
RETURNS TABLE(day date, cumulative_total bigint, new_clients bigint, new_taskers bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO base_total FROM profiles WHERE created_at < p_date_from;

  RETURN QUERY
  WITH days AS (
    SELECT d::date AS day FROM generate_series(p_date_from::date, p_date_to::date, '1 day') d
  ),
  daily AS (
    SELECT
      created_at::date AS day,
      count(*)                                              AS total,
      count(*) FILTER (WHERE role = 'client')               AS clients,
      count(*) FILTER (WHERE role IN ('tasker', 'both'))    AS taskers
    FROM profiles
    WHERE created_at BETWEEN p_date_from AND p_date_to
    GROUP BY 1
  )
  SELECT
    days.day,
    (base_total + COALESCE(sum(d.total) OVER (ORDER BY days.day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW), 0))::bigint AS cumulative_total,
    COALESCE(d.clients, 0)::bigint AS new_clients,
    COALESCE(d.taskers, 0)::bigint AS new_taskers
  FROM days
  LEFT JOIN daily d ON d.day = days.day
  ORDER BY days.day;
END;
$$;

-- ============================================================
-- 4. Top Categories by task count
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_top_categories(p_limit int DEFAULT 10)
RETURNS TABLE(category_name text, task_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT
    COALESCE(c.name, 'Other') AS category_name,
    count(*)::bigint           AS task_count
  FROM tasks t
  LEFT JOIN categories c ON c.id = t.category_id
  GROUP BY c.name
  ORDER BY task_count DESC
  LIMIT p_limit;
END;
$$;

-- ============================================================
-- 5. City Distribution
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_city_distribution(p_limit int DEFAULT 10)
RETURNS TABLE(city_name text, task_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT
    COALESCE(t.city, 'Unknown') AS city_name,
    count(*)::bigint             AS task_count
  FROM tasks t
  WHERE t.city IS NOT NULL AND t.city <> ''
  GROUP BY t.city
  ORDER BY task_count DESC
  LIMIT p_limit;
END;
$$;

-- ============================================================
-- 6. Recent Activity Feed (union of latest events)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_recent_admin_activity(p_limit int DEFAULT 20)
RETURNS TABLE(
  event_type  text,
  event_id    uuid,
  title       text,
  subtitle    text,
  created_at  timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  (
    SELECT 'new_user'::text, p.id, p.full_name, p.role, p.created_at
    FROM profiles p ORDER BY p.created_at DESC LIMIT p_limit
  )
  UNION ALL
  (
    SELECT 'new_task'::text, tk.id, tk.title, tk.status::text, tk.created_at
    FROM tasks tk ORDER BY tk.created_at DESC LIMIT p_limit
  )
  UNION ALL
  (
    SELECT 'kyc_submitted'::text, ud.id, ud.full_name_cnic, 'pending'::text, ud.submitted_at
    FROM user_documents ud ORDER BY ud.submitted_at DESC LIMIT p_limit
  )
  UNION ALL
  (
    SELECT 'withdrawal_requested'::text, wr.id, wr.amount::text, wr.status, wr.created_at
    FROM withdrawal_requests wr ORDER BY wr.created_at DESC LIMIT p_limit
  )
  UNION ALL
  (
    SELECT 'support_ticket'::text, st.id, st.subject, st.status::text, st.created_at
    FROM support_tickets st ORDER BY st.created_at DESC LIMIT p_limit
  )
  UNION ALL
  (
    SELECT 'task_reported'::text, tr.id, tr.reason, tr.status::text, tr.created_at
    FROM task_reports tr ORDER BY tr.created_at DESC LIMIT p_limit
  )
  ORDER BY created_at DESC
  LIMIT p_limit;
END;
$$;
