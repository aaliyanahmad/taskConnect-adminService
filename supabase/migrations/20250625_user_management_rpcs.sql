-- ============================================================
-- Phase 3: User Management RPCs
-- ============================================================

-- ============================================================
-- 1. Users List (paginated, filtered, with total count)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_users_list(
  p_search text DEFAULT NULL,
  p_role text DEFAULT NULL,
  p_v_status text DEFAULT NULL,
  p_account_status text DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, email text, full_name text, phone text, role text,
  profile_image text, v_status text, account_status text,
  avg_rating numeric, total_reviews int, total_tasks_posted int,
  total_tasks_done int, city text, is_online boolean,
  created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM profiles p
  JOIN auth.users au ON au.id = p.id
  WHERE (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR au.email::text ILIKE '%'||p_search||'%' OR p.phone ILIKE '%'||p_search||'%')
    AND (p_role IS NULL OR p.role = p_role)
    AND (p_v_status IS NULL OR p.v_status::text = p_v_status)
    AND (p_account_status IS NULL OR p.account_status::text = p_account_status);

  RETURN QUERY
  SELECT p.id, au.email::text, p.full_name, p.phone, p.role,
    p.profile_image, p.v_status::text, p.account_status::text,
    p.avg_rating, p.total_reviews, p.total_tasks_posted,
    p.total_tasks_done, p.city, p.is_online, p.created_at,
    v_total
  FROM profiles p
  JOIN auth.users au ON au.id = p.id
  WHERE (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR au.email::text ILIKE '%'||p_search||'%' OR p.phone ILIKE '%'||p_search||'%')
    AND (p_role IS NULL OR p.role = p_role)
    AND (p_v_status IS NULL OR p.v_status::text = p_v_status)
    AND (p_account_status IS NULL OR p.account_status::text = p_account_status)
  ORDER BY p.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 2. Single User Detail (with wallet, KYC, referrer)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_user_detail(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result jsonb;
  v_wallet jsonb;
  v_kyc jsonb;
  v_referrer_name text;
  v_referrals_made bigint;
BEGIN
  PERFORM require_admin();

  SELECT jsonb_build_object('id',w.id,'balance',w.balance,'total_earned',w.total_earned,
    'total_spent',w.total_spent,'total_withdrawn',w.total_withdrawn,'is_frozen',w.is_frozen)
  INTO v_wallet FROM wallets w WHERE w.user_id = p_user_id;

  SELECT jsonb_build_object('id',ud.id,'full_name_cnic',ud.full_name_cnic,'cnic_number',ud.cnic_number,
    'issue_date',ud.issue_date,'expiry_date',ud.expiry_date,
    'cnic_front_url',ud.cnic_front_url,'cnic_back_url',ud.cnic_back_url,
    'face_selfie_url',ud.face_selfie_url,'rejection_reason',ud.rejection_reason,
    'submitted_at',ud.submitted_at)
  INTO v_kyc FROM user_documents ud WHERE ud.user_id = p_user_id;

  SELECT ref_p.full_name INTO v_referrer_name
  FROM profiles cur JOIN profiles ref_p ON ref_p.id = cur.referred_by
  WHERE cur.id = p_user_id;

  SELECT count(*) INTO v_referrals_made FROM referrals WHERE referrer_id = p_user_id;

  SELECT jsonb_build_object(
    'id',p.id,'email',au.email,'full_name',p.full_name,'phone',p.phone,'role',p.role,
    'profile_image',p.profile_image,'bio',p.bio,
    'v_status',p.v_status::text,'account_status',p.account_status::text,
    'suspended_reason',p.suspended_reason,'suspended_at',p.suspended_at,
    'avg_rating',p.avg_rating,'total_reviews',p.total_reviews,
    'total_tasks_posted',p.total_tasks_posted,'total_tasks_done',p.total_tasks_done,
    'address',p.address,'city',p.city,'state',p.state,
    'is_online',p.is_online,'last_seen_at',p.last_seen_at,
    'referral_code',p.referral_code,'referred_by',p.referred_by,
    'created_at',p.created_at,
    'wallet',v_wallet,'kyc',v_kyc,
    'referrer_name',v_referrer_name,'referrals_made',v_referrals_made
  ) INTO result
  FROM profiles p JOIN auth.users au ON au.id = p.id
  WHERE p.id = p_user_id;

  RETURN result;
END; $$;

-- ============================================================
-- 3. User Tasks (client or assigned tasker)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_user_tasks(
  p_user_id uuid, p_limit int DEFAULT 100, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, title text, status text, budget_amount numeric,
  final_amount numeric, city text, created_at timestamptz,
  completed_at timestamptz, category_name text,
  user_role_in_task text, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM tasks t WHERE t.client_id = p_user_id OR t.assigned_tasker_id = p_user_id;

  RETURN QUERY
  SELECT t.id, t.title, t.status::text, t.budget_amount, t.final_amount,
    t.city, t.created_at, t.completed_at,
    c.name,
    CASE WHEN t.client_id = p_user_id THEN 'client' ELSE 'tasker' END,
    v_total
  FROM tasks t
  LEFT JOIN categories c ON c.id = t.category_id
  WHERE t.client_id = p_user_id OR t.assigned_tasker_id = p_user_id
  ORDER BY t.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 4. User Offers
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_user_offers(
  p_user_id uuid, p_limit int DEFAULT 100, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, task_id uuid, task_title text, offer_amount numeric,
  status text, message text, created_at timestamptz,
  responded_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total FROM task_offers WHERE tasker_id = p_user_id;

  RETURN QUERY
  SELECT o.id, o.task_id, t.title, o.offer_amount, o.status::text,
    o.message, o.created_at, o.responded_at, v_total
  FROM task_offers o
  JOIN tasks t ON t.id = o.task_id
  WHERE o.tasker_id = p_user_id
  ORDER BY o.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 5. User Transactions
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_user_transactions(
  p_user_id uuid, p_limit int DEFAULT 100, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, type text, amount numeric, balance_before numeric,
  balance_after numeric, status text, description text,
  reference_id text, created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint; v_wallet_id uuid;
BEGIN
  PERFORM require_admin();

  SELECT w.id INTO v_wallet_id FROM wallets w WHERE w.user_id = p_user_id;
  IF v_wallet_id IS NULL THEN RETURN; END IF;

  SELECT count(*) INTO v_total FROM wallet_transactions WHERE wallet_id = v_wallet_id;

  RETURN QUERY
  SELECT wt.id, wt.type::text, wt.amount, wt.balance_before,
    wt.balance_after, wt.status::text, wt.description,
    wt.reference_id, wt.created_at, v_total
  FROM wallet_transactions wt
  WHERE wt.wallet_id = v_wallet_id
  ORDER BY wt.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 6. User Reviews (given + received)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_admin_user_reviews(
  p_user_id uuid, p_limit int DEFAULT 100, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, task_id uuid, task_title text, reviewer_name text,
  reviewee_name text, reviewer_role text, rating int,
  comment text, is_flagged boolean, created_at timestamptz,
  direction text, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total FROM reviews
  WHERE reviewer_id = p_user_id OR reviewee_id = p_user_id;

  RETURN QUERY
  SELECT r.id, r.task_id, t.title,
    reviewer_p.full_name, reviewee_p.full_name,
    r.reviewer_role::text, r.rating, r.comment, r.is_flagged, r.created_at,
    CASE WHEN r.reviewer_id = p_user_id THEN 'given' ELSE 'received' END,
    v_total
  FROM reviews r
  JOIN tasks t ON t.id = r.task_id
  JOIN profiles reviewer_p ON reviewer_p.id = r.reviewer_id
  JOIN profiles reviewee_p ON reviewee_p.id = r.reviewee_id
  WHERE r.reviewer_id = p_user_id OR r.reviewee_id = p_user_id
  ORDER BY r.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 7. Toggle Review Flag
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_toggle_review_flag(
  p_review_id uuid, p_flagged boolean, p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  UPDATE reviews SET
    is_flagged = p_flagged,
    flagged_by = CASE WHEN p_flagged THEN v_admin_id ELSE NULL END,
    flagged_reason = CASE WHEN p_flagged THEN p_reason ELSE NULL END
  WHERE id = p_review_id;

  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
  VALUES(v_admin_id, CASE WHEN p_flagged THEN 'flag_review' ELSE 'unflag_review' END,
    'reviews', p_review_id, jsonb_build_object('flagged', p_flagged, 'reason', p_reason));
END; $$;

-- ============================================================
-- 8. Verification Queue
-- ============================================================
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
END; $$;

-- ============================================================
-- 9. Blocked Users List
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_blocked_users_list(
  p_search text DEFAULT NULL, p_limit int DEFAULT 100, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, blocker_id uuid, blocker_name text, blocked_id uuid,
  blocked_name text, reason text, created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total FROM blocked_users bu
  JOIN profiles blocker ON blocker.id = bu.blocker_id
  JOIN profiles blocked ON blocked.id = bu.blocked_id
  WHERE p_search IS NULL OR blocker.full_name ILIKE '%'||p_search||'%' OR blocked.full_name ILIKE '%'||p_search||'%';

  RETURN QUERY
  SELECT bu.id, bu.blocker_id, blocker.full_name, bu.blocked_id,
    blocked.full_name, bu.reason, bu.created_at, v_total
  FROM blocked_users bu
  JOIN profiles blocker ON blocker.id = bu.blocker_id
  JOIN profiles blocked ON blocked.id = bu.blocked_id
  WHERE p_search IS NULL OR blocker.full_name ILIKE '%'||p_search||'%' OR blocked.full_name ILIKE '%'||p_search||'%'
  ORDER BY bu.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 10. Task Reports List
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_task_reports_list(
  p_status text DEFAULT NULL,
  p_search text DEFAULT NULL,
  p_limit int DEFAULT 100,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, task_id uuid, task_title text, reporter_id uuid,
  reporter_name text, reason text, details text, status text,
  reviewed_by uuid, reviewer_name text, reviewed_at timestamptz,
  created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total FROM task_reports tr
  JOIN tasks t ON t.id = tr.task_id
  JOIN profiles rp ON rp.id = tr.reporter_id
  WHERE (p_status IS NULL OR tr.status::text = p_status)
    AND (p_search IS NULL OR t.title ILIKE '%'||p_search||'%' OR rp.full_name ILIKE '%'||p_search||'%' OR tr.reason ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT tr.id, tr.task_id, t.title, tr.reporter_id, rp.full_name,
    tr.reason, tr.details, tr.status::text,
    tr.reviewed_by, admin_p.full_name, tr.reviewed_at, tr.created_at, v_total
  FROM task_reports tr
  JOIN tasks t ON t.id = tr.task_id
  JOIN profiles rp ON rp.id = tr.reporter_id
  LEFT JOIN admin_users au ON au.id = tr.reviewed_by
  LEFT JOIN profiles admin_p ON admin_p.id = au.auth_user_id
  WHERE (p_status IS NULL OR tr.status::text = p_status)
    AND (p_search IS NULL OR t.title ILIKE '%'||p_search||'%' OR rp.full_name ILIKE '%'||p_search||'%' OR tr.reason ILIKE '%'||p_search||'%')
  ORDER BY tr.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- ============================================================
-- 11. Update Task Report Status
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_task_report(
  p_report_id uuid, p_status text
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  UPDATE task_reports SET
    status = p_status::task_report_status,
    reviewed_by = v_admin_id,
    reviewed_at = now()
  WHERE id = p_report_id;

  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
  VALUES(v_admin_id, 'update_task_report', 'task_reports', p_report_id,
    jsonb_build_object('status', p_status));
END; $$;
