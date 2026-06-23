-- ============================================================
-- Phase 6: Finance RPCs
-- ============================================================

-- 1. Wallets list
CREATE OR REPLACE FUNCTION public.get_admin_wallets_list(
  p_search text DEFAULT NULL,
  p_is_frozen boolean DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  wallet_id uuid, user_id uuid, user_name text, user_image text,
  balance numeric, total_earned numeric, total_spent numeric,
  total_withdrawn numeric, total_topped_up numeric,
  is_frozen boolean, updated_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total FROM wallets w
  JOIN profiles p ON p.id = w.user_id
  WHERE (p_is_frozen IS NULL OR w.is_frozen = p_is_frozen)
    AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT w.id, w.user_id, p.full_name, p.profile_image,
    w.balance, w.total_earned, w.total_spent,
    w.total_withdrawn, w.total_topped_up,
    w.is_frozen, w.updated_at, v_total
  FROM wallets w
  JOIN profiles p ON p.id = w.user_id
  WHERE (p_is_frozen IS NULL OR w.is_frozen = p_is_frozen)
    AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%')
  ORDER BY w.updated_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 2. Wallet transactions for a specific wallet
CREATE OR REPLACE FUNCTION public.get_admin_wallet_transactions(
  p_wallet_id uuid, p_limit int DEFAULT 50, p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, type text, amount numeric, balance_before numeric,
  balance_after numeric, status text, description text,
  reference_id text, gateway text, task_id uuid,
  created_at timestamptz, completed_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total FROM wallet_transactions WHERE wallet_id = p_wallet_id;
  RETURN QUERY
  SELECT wt.id, wt.type::text, wt.amount, wt.balance_before,
    wt.balance_after, wt.status::text, wt.description,
    wt.reference_id, wt.gateway::text, wt.task_id,
    wt.created_at, wt.completed_at, v_total
  FROM wallet_transactions wt
  WHERE wt.wallet_id = p_wallet_id
  ORDER BY wt.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 3. Global transactions ledger
CREATE OR REPLACE FUNCTION public.get_admin_transactions_ledger(
  p_search text DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, wallet_id uuid, user_id uuid, user_name text,
  type text, amount numeric, balance_before numeric,
  balance_after numeric, status text, description text,
  reference_id text, gateway text, task_id uuid, task_title text,
  created_at timestamptz, completed_at timestamptz,
  is_discrepancy boolean, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total
  FROM wallet_transactions wt
  JOIN wallets w ON w.id = wt.wallet_id
  JOIN profiles p ON p.id = w.user_id
  WHERE (p_type IS NULL OR wt.type::text = p_type)
    AND (p_status IS NULL OR wt.status::text = p_status)
    AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR wt.reference_id ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT wt.id, wt.wallet_id, w.user_id, p.full_name,
    wt.type::text, wt.amount, wt.balance_before,
    wt.balance_after, wt.status::text, wt.description,
    wt.reference_id, wt.gateway::text, wt.task_id, t.title,
    wt.created_at, wt.completed_at,
    (round(wt.balance_after - wt.balance_before, 2) != round(wt.amount, 2)) AS is_discrepancy,
    v_total
  FROM wallet_transactions wt
  JOIN wallets w ON w.id = wt.wallet_id
  JOIN profiles p ON p.id = w.user_id
  LEFT JOIN tasks t ON t.id = wt.task_id
  WHERE (p_type IS NULL OR wt.type::text = p_type)
    AND (p_status IS NULL OR wt.status::text = p_status)
    AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR wt.reference_id ILIKE '%'||p_search||'%')
  ORDER BY wt.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 4. Ledger discrepancy count
CREATE OR REPLACE FUNCTION public.get_admin_ledger_discrepancy_count()
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_count bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_count FROM wallet_transactions
  WHERE round(balance_after - balance_before, 2) != round(amount, 2);
  RETURN v_count;
END; $$;

-- 5. Withdrawal requests queue
CREATE OR REPLACE FUNCTION public.get_admin_withdrawal_requests(
  p_status text DEFAULT 'PENDING',
  p_search text DEFAULT NULL,
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, user_id uuid, user_name text, user_image text,
  wallet_balance numeric, wallet_frozen boolean,
  amount numeric, status text, admin_notes text,
  reference_id text, created_at timestamptz, processed_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total
  FROM withdrawal_requests wr
  JOIN profiles p ON p.id = wr.user_id
  WHERE (p_status IS NULL OR wr.status = p_status)
    AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR wr.reference_id ILIKE '%'||p_search||'%');

  RETURN QUERY
  SELECT wr.id, wr.user_id, p.full_name, p.profile_image,
    w.balance, w.is_frozen,
    wr.amount, wr.status, wr.admin_notes,
    wr.reference_id, wr.created_at, wr.processed_at,
    v_total
  FROM withdrawal_requests wr
  JOIN profiles p ON p.id = wr.user_id
  JOIN wallets w ON w.id = wr.wallet_id
  WHERE (p_status IS NULL OR wr.status = p_status)
    AND (p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR wr.reference_id ILIKE '%'||p_search||'%')
  ORDER BY wr.created_at ASC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 6. Payment methods (PCI-safe: excludes gateway_token)
CREATE OR REPLACE FUNCTION public.get_admin_payment_methods(
  p_search text DEFAULT NULL,
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, user_id uuid, user_name text,
  type text, display_name text, masked_number text,
  card_brand text, bank_name text,
  is_default boolean, is_verified boolean,
  created_at timestamptz, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total FROM payment_methods pm
  JOIN profiles p ON p.id = pm.user_id
  WHERE p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR pm.display_name ILIKE '%'||p_search||'%';

  RETURN QUERY
  SELECT pm.id, pm.user_id, p.full_name,
    pm.type::text, pm.display_name, pm.masked_number,
    pm.card_brand::text, pm.bank_name,
    pm.is_default, pm.is_verified,
    pm.created_at, v_total
  FROM payment_methods pm
  JOIN profiles p ON p.id = pm.user_id
  WHERE p_search IS NULL OR p.full_name ILIKE '%'||p_search||'%' OR pm.display_name ILIKE '%'||p_search||'%'
  ORDER BY pm.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 7. Toggle wallet frozen
CREATE OR REPLACE FUNCTION public.admin_toggle_wallet_frozen(
  p_wallet_id uuid, p_frozen boolean
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();
  UPDATE wallets SET is_frozen = p_frozen, updated_at = now() WHERE id = p_wallet_id;
  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
  VALUES(v_admin_id, CASE WHEN p_frozen THEN 'freeze_wallet' ELSE 'unfreeze_wallet' END,
    'wallets', p_wallet_id, jsonb_build_object('is_frozen', p_frozen));
END; $$;
