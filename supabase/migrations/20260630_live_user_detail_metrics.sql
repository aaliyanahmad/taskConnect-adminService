-- Keep the user detail overview tied to source-of-truth rows instead of the
-- denormalized counters on profiles, which may be stale or unmaintained.
CREATE OR REPLACE FUNCTION public.get_admin_user_detail(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result jsonb;
  v_wallet jsonb;
  v_kyc jsonb;
  v_referrer_name text;
  v_referrals_made bigint;
  v_tasks_posted bigint;
  v_tasks_done bigint;
  v_avg_rating numeric;
  v_total_reviews bigint;
BEGIN
  PERFORM require_admin();

  SELECT jsonb_build_object(
    'id', w.id,
    'balance', w.balance,
    'total_earned', w.total_earned,
    'total_spent', w.total_spent,
    'total_withdrawn', w.total_withdrawn,
    'is_frozen', w.is_frozen
  )
  INTO v_wallet
  FROM wallets w
  WHERE w.user_id = p_user_id;

  SELECT jsonb_build_object(
    'id', ud.id,
    'full_name_cnic', ud.full_name_cnic,
    'cnic_number', ud.cnic_number,
    'issue_date', ud.issue_date,
    'expiry_date', ud.expiry_date,
    'cnic_front_url', ud.cnic_front_url,
    'cnic_back_url', ud.cnic_back_url,
    'face_selfie_url', ud.face_selfie_url,
    'rejection_reason', ud.rejection_reason,
    'submitted_at', ud.submitted_at
  )
  INTO v_kyc
  FROM user_documents ud
  WHERE ud.user_id = p_user_id;

  SELECT referrer.full_name
  INTO v_referrer_name
  FROM profiles current_profile
  JOIN profiles referrer ON referrer.id = current_profile.referred_by
  WHERE current_profile.id = p_user_id;

  SELECT count(*) INTO v_referrals_made
  FROM referrals r
  WHERE r.referrer_id = p_user_id;

  SELECT count(*) INTO v_tasks_posted
  FROM tasks t
  WHERE t.client_id = p_user_id;

  SELECT count(*) INTO v_tasks_done
  FROM tasks t
  WHERE t.assigned_tasker_id = p_user_id
    AND t.status::text = 'completed';

  SELECT count(*), COALESCE(round(avg(r.rating)::numeric, 2), 0)
  INTO v_total_reviews, v_avg_rating
  FROM reviews r
  WHERE r.reviewee_id = p_user_id
    AND r.deleted_at IS NULL;

  SELECT jsonb_build_object(
    'id', p.id,
    'email', au.email,
    'full_name', p.full_name,
    'phone', p.phone,
    'role', p.role,
    'profile_image', p.profile_image,
    'bio', p.bio,
    'v_status', p.v_status::text,
    'account_status', p.account_status::text,
    'suspended_reason', p.suspended_reason,
    'suspended_at', p.suspended_at,
    'avg_rating', v_avg_rating,
    'total_reviews', v_total_reviews,
    'total_tasks_posted', v_tasks_posted,
    'total_tasks_done', v_tasks_done,
    'address', p.address,
    'city', p.city,
    'state', p.state,
    'is_online', p.is_online,
    'last_seen_at', p.last_seen_at,
    'referral_code', p.referral_code,
    'referred_by', p.referred_by,
    'created_at', p.created_at,
    'wallet', v_wallet,
    'kyc', v_kyc,
    'referrer_name', v_referrer_name,
    'referrals_made', v_referrals_made
  )
  INTO result
  FROM profiles p
  JOIN auth.users au ON au.id = p.id
  WHERE p.id = p_user_id;

  RETURN result;
END;
$$;

