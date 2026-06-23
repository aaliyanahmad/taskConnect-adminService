-- ============================================================
-- Phase 15: Settings RPCs
-- ============================================================

-- 1. App Config
CREATE OR REPLACE FUNCTION public.get_admin_app_config()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN (SELECT row_to_json(c)::jsonb FROM app_config c ORDER BY c.id LIMIT 1);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_update_app_config(
  p_latest_version text DEFAULT NULL,
  p_force_update boolean DEFAULT NULL,
  p_update_url text DEFAULT NULL,
  p_min_supported_version text DEFAULT NULL,
  p_maintenance_mode boolean DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid; v_before jsonb; v_config_id int;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  SELECT c.id, row_to_json(c)::jsonb INTO v_config_id, v_before FROM app_config c ORDER BY c.id LIMIT 1;

  IF v_config_id IS NULL THEN
    INSERT INTO app_config(latest_version, force_update, update_url, min_supported_version, maintenance_mode)
    VALUES(COALESCE(p_latest_version,'1.0.0'), COALESCE(p_force_update,false), COALESCE(p_update_url,''), p_min_supported_version, COALESCE(p_maintenance_mode,false));
  ELSE
    UPDATE app_config SET
      latest_version = COALESCE(p_latest_version, latest_version),
      force_update = COALESCE(p_force_update, force_update),
      update_url = COALESCE(p_update_url, update_url),
      min_supported_version = COALESCE(p_min_supported_version, min_supported_version),
      maintenance_mode = COALESCE(p_maintenance_mode, maintenance_mode)
    WHERE id = v_config_id;
  END IF;

  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, before_data, after_data)
  VALUES(v_admin_id, 'update_app_config', 'app_config', NULL, v_before,
    jsonb_build_object('latest_version',p_latest_version,'force_update',p_force_update,'maintenance_mode',p_maintenance_mode));
END; $$;

-- 2. FAQs CRUD
CREATE OR REPLACE FUNCTION public.get_admin_faqs()
RETURNS TABLE(id uuid, question text, answer text, category text, sort_order int, is_active boolean, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY SELECT f.id, f.question, f.answer, f.category, f.sort_order, f.is_active, f.created_at
  FROM faqs f ORDER BY f.sort_order, f.created_at;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_upsert_faq(
  p_id uuid DEFAULT NULL,
  p_question text DEFAULT NULL,
  p_answer text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_sort_order int DEFAULT 0,
  p_is_active boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid; v_faq_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  IF p_id IS NOT NULL THEN
    UPDATE faqs SET question=COALESCE(p_question,question), answer=COALESCE(p_answer,answer),
      category=p_category, sort_order=p_sort_order, is_active=p_is_active, updated_at=now()
    WHERE id=p_id RETURNING id INTO v_faq_id;
    INSERT INTO admin_audit_log(admin_id,action,target_table,target_id,after_data)
    VALUES(v_admin_id,'update_faq','faqs',v_faq_id,jsonb_build_object('question',p_question));
  ELSE
    INSERT INTO faqs(question,answer,category,sort_order,is_active)
    VALUES(p_question,p_answer,p_category,p_sort_order,p_is_active) RETURNING id INTO v_faq_id;
    INSERT INTO admin_audit_log(admin_id,action,target_table,target_id,after_data)
    VALUES(v_admin_id,'create_faq','faqs',v_faq_id,jsonb_build_object('question',p_question));
  END IF;
  RETURN v_faq_id;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_delete_faq(p_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();
  DELETE FROM faqs WHERE id = p_id;
  INSERT INTO admin_audit_log(admin_id,action,target_table,target_id)
  VALUES(v_admin_id,'delete_faq','faqs',p_id);
END; $$;

-- 3. Admin Team
CREATE OR REPLACE FUNCTION public.get_admin_team()
RETURNS TABLE(id uuid, auth_user_id uuid, full_name text, email text, role text, is_active boolean, last_login_at timestamptz, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY SELECT au.id, au.auth_user_id, au.full_name, au.email, au.role::text, au.is_active, au.last_login_at, au.created_at
  FROM admin_users au ORDER BY au.created_at;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_upsert_admin_user(
  p_id uuid DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_role text DEFAULT 'viewer',
  p_is_active boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid; v_target_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();
  -- Only super_admin can manage team
  IF NOT EXISTS(SELECT 1 FROM admin_users WHERE auth_user_id=auth.uid() AND role='super_admin') THEN
    RAISE EXCEPTION 'Only super_admin can manage admin team';
  END IF;

  IF p_id IS NOT NULL THEN
    UPDATE admin_users SET full_name=COALESCE(p_full_name,full_name), email=COALESCE(p_email,email),
      role=p_role::admin_role, is_active=p_is_active, updated_at=now()
    WHERE id=p_id RETURNING id INTO v_target_id;
    INSERT INTO admin_audit_log(admin_id,action,target_table,target_id,after_data)
    VALUES(v_admin_id,'update_admin_user','admin_users',v_target_id,jsonb_build_object('role',p_role,'is_active',p_is_active));
  ELSE
    -- For new admin, we need an existing auth user. Look up by email.
    DECLARE v_auth_uid uuid;
    BEGIN
      SELECT au.id INTO v_auth_uid FROM auth.users au WHERE au.email = p_email;
      IF v_auth_uid IS NULL THEN
        RAISE EXCEPTION 'No auth user found with email %. Create the auth account first or use an existing user email.', p_email;
      END IF;
      INSERT INTO admin_users(auth_user_id, full_name, email, role, is_active)
      VALUES(v_auth_uid, p_full_name, p_email, p_role::admin_role, p_is_active)
      RETURNING id INTO v_target_id;
      INSERT INTO admin_audit_log(admin_id,action,target_table,target_id,after_data)
      VALUES(v_admin_id,'create_admin_user','admin_users',v_target_id,jsonb_build_object('email',p_email,'role',p_role));
    END;
  END IF;
  RETURN v_target_id;
END; $$;
