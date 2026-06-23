-- ============================================================
-- Advanced Analytics Center RPCs
-- ============================================================

-- Drop old simple report RPCs to replace with comprehensive versions
DROP FUNCTION IF EXISTS public.get_admin_financial_report(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_admin_user_growth_report(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_admin_task_performance_report(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_admin_cancellation_by_category(timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.get_admin_tasker_leaderboard(timestamptz, timestamptz, int);
DROP FUNCTION IF EXISTS public.get_admin_category_performance(timestamptz, timestamptz);

-- ============================================================
-- 1. Executive Overview (multi-period KPIs with deltas)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_executive_overview()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  PERFORM require_admin();

  WITH periods AS (
    SELECT 'today'::text AS label, CURRENT_DATE::timestamptz AS f, now() AS t, (CURRENT_DATE - interval '1 day')::timestamptz AS pf, CURRENT_DATE::timestamptz AS pt
    UNION ALL SELECT 'yesterday', (CURRENT_DATE - interval '1 day')::timestamptz, CURRENT_DATE::timestamptz, (CURRENT_DATE - interval '2 days')::timestamptz, (CURRENT_DATE - interval '1 day')::timestamptz
    UNION ALL SELECT '7d', (now() - interval '7 days'), now(), (now() - interval '14 days'), (now() - interval '7 days')
    UNION ALL SELECT '30d', (now() - interval '30 days'), now(), (now() - interval '60 days'), (now() - interval '30 days')
    UNION ALL SELECT '90d', (now() - interval '90 days'), now(), (now() - interval '180 days'), (now() - interval '90 days')
    UNION ALL SELECT 'year', (now() - interval '1 year'), now(), (now() - interval '2 years'), (now() - interval '1 year')
  )
  SELECT jsonb_agg(jsonb_build_object(
    'period', p.label,
    'gmv', (SELECT COALESCE(sum(COALESCE(final_amount, budget_amount)),0) FROM tasks WHERE status='completed' AND completed_at BETWEEN p.f AND p.t),
    'prev_gmv', (SELECT COALESCE(sum(COALESCE(final_amount, budget_amount)),0) FROM tasks WHERE status='completed' AND completed_at BETWEEN p.pf AND p.pt),
    'new_users', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p.f AND p.t),
    'prev_new_users', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p.pf AND p.pt),
    'tasks_created', (SELECT count(*) FROM tasks WHERE created_at BETWEEN p.f AND p.t),
    'prev_tasks_created', (SELECT count(*) FROM tasks WHERE created_at BETWEEN p.pf AND p.pt),
    'tasks_completed', (SELECT count(*) FROM tasks WHERE status='completed' AND completed_at BETWEEN p.f AND p.t),
    'prev_tasks_completed', (SELECT count(*) FROM tasks WHERE status='completed' AND completed_at BETWEEN p.pf AND p.pt),
    'active_users', (SELECT count(DISTINCT client_id) + count(DISTINCT assigned_tasker_id) FROM tasks WHERE created_at BETWEEN p.f AND p.t),
    'completion_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status='completed')::numeric/count(*)*100,1) ELSE 0 END FROM tasks WHERE status IN('completed','cancelled') AND created_at BETWEEN p.f AND p.t),
    'escrow_held', (SELECT COALESCE(sum(escrow_amount),0) FROM tasks WHERE payment_status='HELD'),
    'pending_withdrawals', (SELECT count(*) FROM withdrawal_requests WHERE status='PENDING'),
    'pending_withdrawal_amount', (SELECT COALESCE(sum(amount),0) FROM withdrawal_requests WHERE status='PENDING'),
    'kyc_approval_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE v_status::text='approved')::numeric/count(*)*100,1) ELSE 0 END FROM profiles WHERE created_at BETWEEN p.f AND p.t AND v_status::text IN('approved','rejected','pending'))
  )) INTO result FROM periods p;

  RETURN result;
END; $$;

-- ============================================================
-- 2. Financial Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_financial_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'summary', jsonb_build_object(
      'gmv', (SELECT COALESCE(sum(COALESCE(final_amount,budget_amount)),0) FROM tasks WHERE status='completed' AND completed_at BETWEEN p_from AND p_to),
      'total_escrow', (SELECT COALESCE(sum(escrow_amount),0) FROM tasks WHERE payment_status='HELD'),
      'released_payments', (SELECT COALESCE(sum(escrow_amount),0) FROM tasks WHERE payment_status='RELEASED' AND completed_at BETWEEN p_from AND p_to),
      'refunds', (SELECT COALESCE(sum(amount),0) FROM wallet_transactions WHERE type::text='refund' AND created_at BETWEEN p_from AND p_to),
      'withdrawals_approved', (SELECT COALESCE(sum(amount),0) FROM withdrawal_requests WHERE status='APPROVED' AND processed_at BETWEEN p_from AND p_to),
      'withdrawals_count', (SELECT count(*) FROM withdrawal_requests WHERE status='APPROVED' AND processed_at BETWEEN p_from AND p_to),
      'topups', (SELECT COALESCE(sum(amount),0) FROM wallet_transactions WHERE type::text='deposit' AND status::text='completed' AND created_at BETWEEN p_from AND p_to),
      'referral_rewards', (SELECT COALESCE(sum(reward_amount),0) FROM referrals WHERE status::text='completed' AND completed_at BETWEEN p_from AND p_to)
    ),
    'wallet_stats', jsonb_build_object(
      'total_balance', (SELECT COALESCE(sum(balance),0) FROM wallets),
      'avg_balance', (SELECT COALESCE(round(avg(balance)::numeric,2),0) FROM wallets),
      'frozen_count', (SELECT count(*) FROM wallets WHERE is_frozen),
      'zero_balance', (SELECT count(*) FROM wallets WHERE balance=0),
      'top_wallets', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (SELECT p.full_name,w.balance FROM wallets w JOIN profiles p ON p.id=w.user_id ORDER BY w.balance DESC LIMIT 10) t)
    ),
    'withdrawal_metrics', jsonb_build_object(
      'pending_count', (SELECT count(*) FROM withdrawal_requests WHERE status='PENDING'),
      'pending_amount', (SELECT COALESCE(sum(amount),0) FROM withdrawal_requests WHERE status='PENDING'),
      'approved_count', (SELECT count(*) FROM withdrawal_requests WHERE status='APPROVED' AND processed_at BETWEEN p_from AND p_to),
      'rejected_count', (SELECT count(*) FROM withdrawal_requests WHERE status='REJECTED' AND processed_at BETWEEN p_from AND p_to),
      'rejection_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status='REJECTED')::numeric/count(*)*100,1) ELSE 0 END FROM withdrawal_requests WHERE processed_at BETWEEN p_from AND p_to)
    ),
    'revenue_by_category', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(c.name,'Other') AS category, COALESCE(sum(COALESCE(tk.final_amount,tk.budget_amount)),0) AS gmv, count(*) AS tasks
      FROM tasks tk LEFT JOIN categories c ON c.id=tk.category_id WHERE tk.status='completed' AND tk.completed_at BETWEEN p_from AND p_to
      GROUP BY c.name ORDER BY gmv DESC
    ) t),
    'daily_revenue', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      WITH days AS (SELECT d::date AS day FROM generate_series(p_from::date,p_to::date,'1 day') d)
      SELECT days.day, COALESCE(sum(COALESCE(tk.final_amount,tk.budget_amount)),0) AS gmv,
        count(tk.id) AS tasks
      FROM days LEFT JOIN tasks tk ON tk.completed_at::date=days.day AND tk.status='completed'
      GROUP BY days.day ORDER BY days.day
    ) t)
  );
END; $$;

-- ============================================================
-- 3. User Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'growth', jsonb_build_object(
      'total', (SELECT count(*) FROM profiles),
      'new_signups', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_from AND p_to),
      'new_clients', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_from AND p_to AND role='client'),
      'new_taskers', (SELECT count(*) FROM profiles WHERE created_at BETWEEN p_from AND p_to AND role IN('tasker','both')),
      'verified', (SELECT count(*) FROM profiles WHERE v_status::text='approved'),
      'daily_signups', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
        WITH days AS (SELECT d::date AS day FROM generate_series(p_from::date,p_to::date,'1 day') d)
        SELECT days.day, count(p.id) AS signups,
          count(p.id) FILTER(WHERE p.role='client') AS clients,
          count(p.id) FILTER(WHERE p.role IN('tasker','both')) AS taskers
        FROM days LEFT JOIN profiles p ON p.created_at::date=days.day GROUP BY days.day ORDER BY days.day
      ) t)
    ),
    'funnel', jsonb_build_object(
      'total_signups', (SELECT count(*) FROM profiles),
      'profile_with_phone', (SELECT count(*) FROM profiles WHERE phone IS NOT NULL),
      'kyc_submitted', (SELECT count(*) FROM user_documents),
      'kyc_approved', (SELECT count(*) FROM profiles WHERE v_status::text='approved'),
      'posted_task', (SELECT count(DISTINCT client_id) FROM tasks),
      'completed_task', (SELECT count(DISTINCT client_id) FROM tasks WHERE status='completed')
    ),
    'retention', jsonb_build_object(
      'active_1d', (SELECT count(*) FROM profiles WHERE last_seen_at >= now()-interval '1 day'),
      'active_7d', (SELECT count(*) FROM profiles WHERE last_seen_at >= now()-interval '7 days'),
      'active_30d', (SELECT count(*) FROM profiles WHERE last_seen_at >= now()-interval '30 days'),
      'inactive_30d', (SELECT count(*) FROM profiles WHERE (last_seen_at < now()-interval '30 days') OR (last_seen_at IS NULL AND created_at < now()-interval '30 days')),
      'inactive_60d', (SELECT count(*) FROM profiles WHERE (last_seen_at < now()-interval '60 days') OR (last_seen_at IS NULL AND created_at < now()-interval '60 days')),
      'inactive_90d', (SELECT count(*) FROM profiles WHERE (last_seen_at < now()-interval '90 days') OR (last_seen_at IS NULL AND created_at < now()-interval '90 days'))
    ),
    'power_users', jsonb_build_object(
      'top_clients', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
        SELECT p.id,p.full_name,p.profile_image,p.total_tasks_posted,p.avg_rating FROM profiles p WHERE p.total_tasks_posted>0 ORDER BY p.total_tasks_posted DESC LIMIT 10
      ) t),
      'top_taskers', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
        SELECT p.id,p.full_name,p.profile_image,p.total_tasks_done,p.avg_rating,COALESCE(w.total_earned,0) AS total_earned
        FROM profiles p LEFT JOIN wallets w ON w.user_id=p.id WHERE p.total_tasks_done>0 ORDER BY p.total_tasks_done DESC LIMIT 10
      ) t),
      'highest_earners', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
        SELECT p.id,p.full_name,p.profile_image,w.total_earned,p.avg_rating
        FROM wallets w JOIN profiles p ON p.id=w.user_id WHERE w.total_earned>0 ORDER BY w.total_earned DESC LIMIT 10
      ) t)
    ),
    'by_city', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(city,'Unknown') AS city,count(*) AS users FROM profiles WHERE city IS NOT NULL AND city!='' GROUP BY city ORDER BY count(*) DESC LIMIT 15
    ) t)
  );
END; $$;

-- ============================================================
-- 4. Marketplace Analytics (task funnel + offer health)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_marketplace_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'task_funnel', jsonb_build_object(
      'posted', (SELECT count(*) FROM tasks WHERE created_at BETWEEN p_from AND p_to),
      'received_offer', (SELECT count(DISTINCT task_id) FROM task_offers WHERE created_at BETWEEN p_from AND p_to),
      'offer_accepted', (SELECT count(DISTINCT task_id) FROM task_offers WHERE status::text='accepted' AND created_at BETWEEN p_from AND p_to),
      'assigned', (SELECT count(*) FROM tasks WHERE assigned_tasker_id IS NOT NULL AND created_at BETWEEN p_from AND p_to),
      'started', (SELECT count(*) FROM tasks WHERE started_at IS NOT NULL AND created_at BETWEEN p_from AND p_to),
      'completed', (SELECT count(*) FROM tasks WHERE status='completed' AND created_at BETWEEN p_from AND p_to),
      'reviewed', (SELECT count(DISTINCT task_id) FROM reviews WHERE created_at BETWEEN p_from AND p_to)
    ),
    'offer_health', jsonb_build_object(
      'total_offers', (SELECT count(*) FROM task_offers WHERE created_at BETWEEN p_from AND p_to),
      'acceptance_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status::text='accepted')::numeric/count(*)*100,1) ELSE 0 END FROM task_offers WHERE created_at BETWEEN p_from AND p_to),
      'avg_offers_per_task', (SELECT COALESCE(round(avg(offer_count)::numeric,1),0) FROM tasks WHERE created_at BETWEEN p_from AND p_to AND offer_count>0),
      'avg_offer_to_budget', (SELECT COALESCE(round(avg(CASE WHEN t.budget_amount>0 THEN o.offer_amount/t.budget_amount*100 END)::numeric,1),0) FROM task_offers o JOIN tasks t ON t.id=o.task_id WHERE o.created_at BETWEEN p_from AND p_to),
      'avg_time_to_first_offer_hrs', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (first_offer-t.created_at))/3600)::numeric,1),0) FROM tasks t JOIN LATERAL (SELECT min(created_at) AS first_offer FROM task_offers WHERE task_id=t.id) fo ON true WHERE t.created_at BETWEEN p_from AND p_to AND fo.first_offer IS NOT NULL)
    ),
    'kpis', jsonb_build_object(
      'task_success_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status='completed')::numeric/count(*)*100,1) ELSE 0 END FROM tasks WHERE created_at BETWEEN p_from AND p_to AND status IN('completed','cancelled')),
      'assignment_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE assigned_tasker_id IS NOT NULL)::numeric/count(*)*100,1) ELSE 0 END FROM tasks WHERE created_at BETWEEN p_from AND p_to),
      'cancellation_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status='cancelled')::numeric/count(*)*100,1) ELSE 0 END FROM tasks WHERE created_at BETWEEN p_from AND p_to),
      'avg_completion_time_hrs', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM(completed_at-started_at))/3600)::numeric,1),0) FROM tasks WHERE completed_at IS NOT NULL AND started_at IS NOT NULL AND completed_at BETWEEN p_from AND p_to)
    )
  );
END; $$;

-- ============================================================
-- 5. Task Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_task_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'lifecycle', jsonb_build_object(
      'open', (SELECT count(*) FROM tasks WHERE status='open' AND is_active),
      'assigned', (SELECT count(*) FROM tasks WHERE status='assigned'),
      'in_progress', (SELECT count(*) FROM tasks WHERE status='in_progress'),
      'completed', (SELECT count(*) FROM tasks WHERE status='completed' AND completed_at BETWEEN p_from AND p_to),
      'cancelled', (SELECT count(*) FROM tasks WHERE status='cancelled' AND cancelled_at BETWEEN p_from AND p_to),
      'disputed', (SELECT count(*) FROM tasks WHERE status='disputed')
    ),
    'time_metrics', jsonb_build_object(
      'avg_to_first_offer', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM(fo.t-tk.created_at))/3600)::numeric,1),0) FROM tasks tk JOIN LATERAL(SELECT min(created_at) AS t FROM task_offers WHERE task_id=tk.id) fo ON fo.t IS NOT NULL WHERE tk.created_at BETWEEN p_from AND p_to),
      'avg_to_assignment', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM(started_at-created_at))/3600)::numeric,1),0) FROM tasks WHERE started_at IS NOT NULL AND created_at BETWEEN p_from AND p_to),
      'avg_to_completion', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM(completed_at-started_at))/3600)::numeric,1),0) FROM tasks WHERE completed_at IS NOT NULL AND started_at IS NOT NULL AND completed_at BETWEEN p_from AND p_to),
      'median_to_completion', (SELECT COALESCE(round(percentile_cont(0.5) WITHIN GROUP(ORDER BY EXTRACT(EPOCH FROM(completed_at-started_at))/3600)::numeric,1),0) FROM tasks WHERE completed_at IS NOT NULL AND started_at IS NOT NULL AND completed_at BETWEEN p_from AND p_to)
    ),
    'cancellations_by_category', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(c.name,'Other') AS category, count(*) AS total,
        count(*) FILTER(WHERE tk.status='cancelled') AS cancelled,
        CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE tk.status='cancelled')::numeric/count(*)*100,1) ELSE 0 END AS rate
      FROM tasks tk LEFT JOIN categories c ON c.id=tk.category_id WHERE tk.created_at BETWEEN p_from AND p_to GROUP BY c.name ORDER BY total DESC
    ) t),
    'cancellations_by_city', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(city,'Unknown') AS city, count(*) AS total,
        count(*) FILTER(WHERE status='cancelled') AS cancelled,
        CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status='cancelled')::numeric/count(*)*100,1) ELSE 0 END AS rate
      FROM tasks WHERE created_at BETWEEN p_from AND p_to AND city IS NOT NULL GROUP BY city ORDER BY total DESC LIMIT 15
    ) t),
    'budget_analytics', jsonb_build_object(
      'avg_budget', (SELECT COALESCE(round(avg(budget_amount)::numeric,0),0) FROM tasks WHERE created_at BETWEEN p_from AND p_to),
      'avg_final_price', (SELECT COALESCE(round(avg(final_amount)::numeric,0),0) FROM tasks WHERE final_amount IS NOT NULL AND completed_at BETWEEN p_from AND p_to),
      'avg_budget_variance_pct', (SELECT COALESCE(round(avg(CASE WHEN budget_amount>0 THEN (COALESCE(final_amount,budget_amount)-budget_amount)/budget_amount*100 END)::numeric,1),0) FROM tasks WHERE status='completed' AND completed_at BETWEEN p_from AND p_to),
      'by_range', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
        SELECT CASE WHEN budget_amount<500 THEN '0-500' WHEN budget_amount<2000 THEN '500-2K' WHEN budget_amount<5000 THEN '2K-5K' WHEN budget_amount<10000 THEN '5K-10K' ELSE '10K+' END AS range,
          count(*) AS tasks, COALESCE(round(avg(budget_amount)::numeric,0),0) AS avg_budget
        FROM tasks WHERE created_at BETWEEN p_from AND p_to GROUP BY 1 ORDER BY min(budget_amount)
      ) t)
    ),
    'daily_tasks', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      WITH days AS (SELECT d::date AS day FROM generate_series(p_from::date,p_to::date,'1 day') d)
      SELECT days.day, count(tk.id) FILTER(WHERE tk.created_at::date=days.day) AS created,
        count(tk.id) FILTER(WHERE tk.completed_at::date=days.day) AS completed,
        count(tk.id) FILTER(WHERE tk.cancelled_at::date=days.day) AS cancelled
      FROM days LEFT JOIN tasks tk ON (tk.created_at::date=days.day OR tk.completed_at::date=days.day OR tk.cancelled_at::date=days.day)
      GROUP BY days.day ORDER BY days.day
    ) t)
  );
END; $$;

-- ============================================================
-- 6. Tasker Performance Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_tasker_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now(),
  p_limit int DEFAULT 20
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'leaderboard', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT p.id,p.full_name,p.profile_image,count(tk.id) AS tasks_completed,p.avg_rating,
        COALESCE(w.total_earned,0) AS total_earned,
        COALESCE(round(avg(EXTRACT(EPOCH FROM(tk.completed_at-tk.started_at))/3600)::numeric,1),0) AS avg_completion_hrs,
        (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status::text='accepted')::numeric/count(*)*100,1) ELSE 0 END FROM task_offers WHERE tasker_id=p.id) AS offer_acceptance_rate,
        (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status='completed')::numeric/count(*)*100,1) ELSE 0 END FROM tasks WHERE assigned_tasker_id=p.id) AS completion_rate
      FROM profiles p
      JOIN tasks tk ON tk.assigned_tasker_id=p.id AND tk.status='completed' AND tk.completed_at BETWEEN p_from AND p_to
      LEFT JOIN wallets w ON w.user_id=p.id
      GROUP BY p.id,p.full_name,p.profile_image,p.avg_rating,w.total_earned
      ORDER BY count(tk.id) DESC LIMIT p_limit
    ) t),
    'risk_indicators', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT p.id,p.full_name,p.profile_image,p.avg_rating,p.total_reviews,
        (SELECT count(*) FROM tasks WHERE assigned_tasker_id=p.id AND status='cancelled') AS cancellations,
        (SELECT count(*) FROM task_offers WHERE tasker_id=p.id AND status::text='rejected') AS rejections,
        p.account_status::text
      FROM profiles p
      WHERE p.role IN('tasker','both') AND (
        p.avg_rating>0 AND p.avg_rating<2.5 AND p.total_reviews>=3
        OR (SELECT count(*) FROM tasks WHERE assigned_tasker_id=p.id AND status='cancelled')>=3
      )
      ORDER BY p.avg_rating ASC LIMIT 20
    ) t),
    'summary', jsonb_build_object(
      'total_active_taskers', (SELECT count(DISTINCT assigned_tasker_id) FROM tasks WHERE completed_at BETWEEN p_from AND p_to),
      'avg_tasks_per_tasker', (SELECT COALESCE(round(avg(cnt)::numeric,1),0) FROM (SELECT count(*) AS cnt FROM tasks WHERE status='completed' AND completed_at BETWEEN p_from AND p_to GROUP BY assigned_tasker_id) s),
      'avg_rating', (SELECT COALESCE(round(avg(avg_rating)::numeric,2),0) FROM profiles WHERE role IN('tasker','both') AND avg_rating>0)
    )
  );
END; $$;

-- ============================================================
-- 7. Category Intelligence
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_category_intelligence(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
    SELECT c.id,c.name,c.color_hex,c.icon_name,c.is_active,
      count(tk.id) AS tasks_posted,
      count(tk.id) FILTER(WHERE tk.status='completed') AS tasks_completed,
      count(tk.id) FILTER(WHERE tk.status='cancelled') AS tasks_cancelled,
      COALESCE(sum(COALESCE(tk.final_amount,tk.budget_amount)) FILTER(WHERE tk.status='completed'),0) AS gmv,
      COALESCE(round(avg(tk.budget_amount)::numeric,0),0) AS avg_budget,
      COALESCE(round(avg(EXTRACT(EPOCH FROM(tk.completed_at-tk.started_at))/3600) FILTER(WHERE tk.completed_at IS NOT NULL AND tk.started_at IS NOT NULL)::numeric,1),0) AS avg_completion_hrs,
      CASE WHEN count(tk.id)>0 THEN round(count(tk.id) FILTER(WHERE tk.status='cancelled')::numeric/count(tk.id)*100,1) ELSE 0 END AS cancellation_rate,
      CASE WHEN count(tk.id)>0 THEN round(count(tk.id) FILTER(WHERE tk.status='completed')::numeric/count(tk.id)*100,1) ELSE 0 END AS completion_rate
    FROM categories c
    LEFT JOIN tasks tk ON tk.category_id=c.id AND tk.created_at BETWEEN p_from AND p_to
    GROUP BY c.id,c.name,c.color_hex,c.icon_name,c.is_active
    ORDER BY count(tk.id) DESC
  ) t);
END; $$;

-- ============================================================
-- 8. Geographic Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_geographic_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'by_city', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(tk.city,'Unknown') AS city,
        count(*) AS tasks, count(*) FILTER(WHERE tk.status='completed') AS completed,
        COALESCE(sum(COALESCE(tk.final_amount,tk.budget_amount)) FILTER(WHERE tk.status='completed'),0) AS gmv,
        (SELECT count(*) FROM profiles p WHERE p.city=tk.city) AS users,
        CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE tk.status='completed')::numeric/count(*)*100,1) ELSE 0 END AS completion_rate
      FROM tasks tk WHERE tk.created_at BETWEEN p_from AND p_to AND tk.city IS NOT NULL AND tk.city!='' GROUP BY tk.city ORDER BY count(*) DESC LIMIT 20
    ) t),
    'user_distribution', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(city,'Unknown') AS city, count(*) AS users,
        count(*) FILTER(WHERE role='client') AS clients,
        count(*) FILTER(WHERE role IN('tasker','both')) AS taskers
      FROM profiles WHERE city IS NOT NULL AND city!='' GROUP BY city ORDER BY count(*) DESC LIMIT 20
    ) t)
  );
END; $$;

-- ============================================================
-- 9. Verification Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_verification_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'overview', jsonb_build_object(
      'submitted', (SELECT count(*) FROM user_documents WHERE submitted_at BETWEEN p_from AND p_to),
      'approved', (SELECT count(*) FROM profiles WHERE v_status::text='approved' AND updated_at BETWEEN p_from AND p_to),
      'rejected', (SELECT count(*) FROM profiles WHERE v_status::text='rejected' AND updated_at BETWEEN p_from AND p_to),
      'pending', (SELECT count(*) FROM profiles WHERE v_status::text='pending'),
      'approval_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE v_status::text='approved')::numeric/count(*)*100,1) ELSE 0 END FROM profiles WHERE v_status::text IN('approved','rejected') AND updated_at BETWEEN p_from AND p_to)
    ),
    'rejection_reasons', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT COALESCE(ud.rejection_reason,'Unspecified') AS reason, count(*) AS cnt
      FROM user_documents ud JOIN profiles p ON p.id=ud.user_id
      WHERE p.v_status::text='rejected' AND ud.rejection_reason IS NOT NULL
      GROUP BY ud.rejection_reason ORDER BY count(*) DESC LIMIT 10
    ) t),
    'daily', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      WITH days AS (SELECT d::date AS day FROM generate_series(p_from::date,p_to::date,'1 day') d)
      SELECT days.day, count(ud.id) AS submitted
      FROM days LEFT JOIN user_documents ud ON ud.submitted_at::date=days.day GROUP BY days.day ORDER BY days.day
    ) t)
  );
END; $$;

-- ============================================================
-- 10. Support Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_support_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'overview', jsonb_build_object(
      'total_tickets', (SELECT count(*) FROM support_tickets WHERE created_at BETWEEN p_from AND p_to),
      'open', (SELECT count(*) FROM support_tickets WHERE status::text IN('open','in_progress')),
      'resolved', (SELECT count(*) FROM support_tickets WHERE status::text='resolved' AND resolved_at BETWEEN p_from AND p_to),
      'avg_resolution_hrs', (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM(resolved_at-created_at))/3600)::numeric,1),0) FROM support_tickets WHERE resolved_at IS NOT NULL AND resolved_at BETWEEN p_from AND p_to)
    ),
    'by_priority', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT priority::text, count(*) AS cnt FROM support_tickets WHERE created_at BETWEEN p_from AND p_to GROUP BY priority ORDER BY count(*) DESC
    ) t),
    'ai_chats', jsonb_build_object(
      'total_messages', (SELECT count(*) FROM ai_chat_messages WHERE created_at BETWEEN p_from AND p_to),
      'unique_users', (SELECT count(DISTINCT user_id) FROM ai_chat_messages WHERE created_at BETWEEN p_from AND p_to)
    )
  );
END; $$;

-- ============================================================
-- 11. Referral Analytics
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_referral_analytics(
  p_from timestamptz DEFAULT (now()-interval '30 days'), p_to timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN jsonb_build_object(
    'overview', jsonb_build_object(
      'total_referrals', (SELECT count(*) FROM referrals WHERE created_at BETWEEN p_from AND p_to),
      'completed', (SELECT count(*) FROM referrals WHERE status::text='completed' AND completed_at BETWEEN p_from AND p_to),
      'pending', (SELECT count(*) FROM referrals WHERE status::text='pending'),
      'conversion_rate', (SELECT CASE WHEN count(*)>0 THEN round(count(*) FILTER(WHERE status::text='completed')::numeric/count(*)*100,1) ELSE 0 END FROM referrals WHERE created_at BETWEEN p_from AND p_to),
      'total_rewards', (SELECT COALESCE(sum(reward_amount),0) FROM referrals WHERE status::text='completed' AND completed_at BETWEEN p_from AND p_to)
    ),
    'top_referrers', (SELECT COALESCE(jsonb_agg(row_to_json(t)),'[]'::jsonb) FROM (
      SELECT p.id,p.full_name,p.profile_image,count(r.id) AS referrals,COALESCE(sum(r.reward_amount),0) AS rewards
      FROM referrals r JOIN profiles p ON p.id=r.referrer_id
      WHERE r.created_at BETWEEN p_from AND p_to
      GROUP BY p.id,p.full_name,p.profile_image ORDER BY count(r.id) DESC LIMIT 10
    ) t)
  );
END; $$;
