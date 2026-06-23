-- ============================================================
-- Phase 13: Reports & Analytics + Phase 14: Audit Log
-- ============================================================

-- 1. Financial report
CREATE OR REPLACE FUNCTION public.get_admin_financial_report(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'gmv', (SELECT COALESCE(sum(COALESCE(final_amount, budget_amount)), 0) FROM tasks WHERE status = 'completed' AND completed_at BETWEEN p_date_from AND p_date_to),
    'escrow_held', (SELECT COALESCE(sum(escrow_amount), 0) FROM tasks WHERE payment_status = 'HELD'),
    'withdrawals_paid', (SELECT COALESCE(sum(amount), 0) FROM withdrawal_requests WHERE status = 'APPROVED' AND processed_at BETWEEN p_date_from AND p_date_to),
    'withdrawals_count', (SELECT count(*) FROM withdrawal_requests WHERE status = 'APPROVED' AND processed_at BETWEEN p_date_from AND p_date_to),
    'topups', (SELECT COALESCE(sum(amount), 0) FROM wallet_transactions WHERE type::text = 'deposit' AND status::text = 'completed' AND created_at BETWEEN p_date_from AND p_date_to),
    'referral_payouts', (SELECT COALESCE(sum(reward_amount), 0) FROM referrals WHERE status::text = 'completed' AND completed_at BETWEEN p_date_from AND p_date_to),
    'total_wallet_balance', (SELECT COALESCE(sum(balance), 0) FROM wallets),
    'total_earned', (SELECT COALESCE(sum(total_earned), 0) FROM wallets)
  );
END; $$;

-- 2. User growth report
CREATE OR REPLACE FUNCTION public.get_admin_user_growth_report(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'total_users', (SELECT count(*) FROM profiles),
    'new_signups', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_date_from AND p_date_to),
    'new_clients', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_date_from AND p_date_to AND role = 'client'),
    'new_taskers', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_date_from AND p_date_to AND role IN ('tasker','both')),
    'verified_total', (SELECT count(*) FROM profiles WHERE v_status::text = 'approved'),
    'verification_rate', (SELECT CASE WHEN count(*) > 0 THEN round(count(*) FILTER (WHERE v_status::text = 'approved')::numeric / count(*) * 100, 1) ELSE 0 END FROM profiles WHERE created_at BETWEEN p_date_from AND p_date_to),
    'inactive_30d', (SELECT count(*) FROM profiles WHERE last_seen_at < now() - interval '30 days' OR (last_seen_at IS NULL AND created_at < now() - interval '30 days')),
    'inactive_60d', (SELECT count(*) FROM profiles WHERE last_seen_at < now() - interval '60 days' OR (last_seen_at IS NULL AND created_at < now() - interval '60 days')),
    'inactive_90d', (SELECT count(*) FROM profiles WHERE last_seen_at < now() - interval '90 days' OR (last_seen_at IS NULL AND created_at < now() - interval '90 days'))
  );
END; $$;

-- 3. Task performance report
CREATE OR REPLACE FUNCTION public.get_admin_task_performance_report(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'total_created', (SELECT count(*) FROM tasks WHERE created_at BETWEEN p_date_from AND p_date_to),
    'total_completed', (SELECT count(*) FROM tasks WHERE status = 'completed' AND completed_at BETWEEN p_date_from AND p_date_to),
    'total_cancelled', (SELECT count(*) FROM tasks WHERE status = 'cancelled' AND cancelled_at BETWEEN p_date_from AND p_date_to),
    'completion_rate', (SELECT CASE WHEN count(*) > 0 THEN round(count(*) FILTER (WHERE status = 'completed')::numeric / count(*) * 100, 1) ELSE 0 END FROM tasks WHERE created_at BETWEEN p_date_from AND p_date_to AND status IN ('completed','cancelled')),
    'cancellation_rate', (SELECT CASE WHEN count(*) > 0 THEN round(count(*) FILTER (WHERE status = 'cancelled')::numeric / count(*) * 100, 1) ELSE 0 END FROM tasks WHERE created_at BETWEEN p_date_from AND p_date_to AND status IN ('completed','cancelled')),
    'avg_time_to_start_hrs', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (started_at - created_at)) / 3600)::numeric, 1), 0) FROM tasks WHERE started_at IS NOT NULL AND created_at BETWEEN p_date_from AND p_date_to),
    'avg_time_to_complete_hrs', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (completed_at - started_at)) / 3600)::numeric, 1), 0) FROM tasks WHERE completed_at IS NOT NULL AND started_at IS NOT NULL AND completed_at BETWEEN p_date_from AND p_date_to)
  );
END; $$;

-- 4. Cancellations by category
CREATE OR REPLACE FUNCTION public.get_admin_cancellation_by_category(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to timestamptz DEFAULT now()
)
RETURNS TABLE(category_name text, total bigint, cancelled bigint, rate numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT COALESCE(c.name, 'Other'),
    count(*)::bigint,
    count(*) FILTER (WHERE t.status = 'cancelled')::bigint,
    CASE WHEN count(*) > 0 THEN round(count(*) FILTER (WHERE t.status = 'cancelled')::numeric / count(*) * 100, 1) ELSE 0 END
  FROM tasks t LEFT JOIN categories c ON c.id = t.category_id
  WHERE t.created_at BETWEEN p_date_from AND p_date_to
  GROUP BY c.name ORDER BY count(*) DESC;
END; $$;

-- 5. Tasker leaderboard
CREATE OR REPLACE FUNCTION public.get_admin_tasker_leaderboard(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to timestamptz DEFAULT now(),
  p_limit int DEFAULT 20
)
RETURNS TABLE(
  user_id uuid, full_name text, profile_image text,
  tasks_completed bigint, avg_rating numeric, total_earned numeric
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT p.id, p.full_name, p.profile_image,
    count(t.id)::bigint,
    p.avg_rating,
    COALESCE(w.total_earned, 0)
  FROM profiles p
  JOIN tasks t ON t.assigned_tasker_id = p.id AND t.status = 'completed' AND t.completed_at BETWEEN p_date_from AND p_date_to
  LEFT JOIN wallets w ON w.user_id = p.id
  GROUP BY p.id, p.full_name, p.profile_image, p.avg_rating, w.total_earned
  ORDER BY count(t.id) DESC
  LIMIT p_limit;
END; $$;

-- 6. Category performance
CREATE OR REPLACE FUNCTION public.get_admin_category_performance(
  p_date_from timestamptz DEFAULT (now() - interval '30 days'),
  p_date_to timestamptz DEFAULT now()
)
RETURNS TABLE(category_name text, task_count bigint, completed bigint, gmv numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT COALESCE(c.name, 'Other'),
    count(*)::bigint,
    count(*) FILTER (WHERE t.status = 'completed')::bigint,
    COALESCE(sum(COALESCE(t.final_amount, t.budget_amount)) FILTER (WHERE t.status = 'completed'), 0)
  FROM tasks t LEFT JOIN categories c ON c.id = t.category_id
  WHERE t.created_at BETWEEN p_date_from AND p_date_to
  GROUP BY c.name ORDER BY count(*) DESC;
END; $$;

-- ============================================================
-- Phase 14: Audit Log
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_admin_audit_log(
  p_search text DEFAULT NULL,
  p_admin_id uuid DEFAULT NULL,
  p_action text DEFAULT NULL,
  p_target_table text DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, admin_id uuid, admin_name text, admin_email text,
  action text, target_table text, target_id uuid,
  before_data jsonb, after_data jsonb, notes text,
  ip_address text, created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM admin_audit_log al
  JOIN admin_users au ON au.id = al.admin_id
  WHERE (p_admin_id IS NULL OR al.admin_id = p_admin_id)
    AND (p_action IS NULL OR al.action = p_action)
    AND (p_target_table IS NULL OR al.target_table = p_target_table)
    AND (p_search IS NULL OR al.action ILIKE '%'||p_search||'%' OR al.notes ILIKE '%'||p_search||'%' OR au.full_name ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT al.id, al.admin_id, au.full_name, au.email,
    al.action, al.target_table, al.target_id,
    al.before_data, al.after_data, al.notes,
    al.ip_address, al.created_at, v_total
  FROM admin_audit_log al
  JOIN admin_users au ON au.id = al.admin_id
  WHERE (p_admin_id IS NULL OR al.admin_id = p_admin_id)
    AND (p_action IS NULL OR al.action = p_action)
    AND (p_target_table IS NULL OR al.target_table = p_target_table)
    AND (p_search IS NULL OR al.action ILIKE '%'||p_search||'%' OR al.notes ILIKE '%'||p_search||'%' OR au.full_name ILIKE '%'||p_search||'%')
  ORDER BY al.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- Distinct action types for filter dropdown
CREATE OR REPLACE FUNCTION public.get_admin_audit_actions()
RETURNS TABLE(action text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY SELECT DISTINCT al.action FROM admin_audit_log al ORDER BY al.action;
END; $$;

-- Distinct target tables for filter dropdown
CREATE OR REPLACE FUNCTION public.get_admin_audit_tables()
RETURNS TABLE(target_table text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY SELECT DISTINCT al.target_table FROM admin_audit_log al ORDER BY al.target_table;
END; $$;
