-- ============================================================
-- Phase 4: Task & Category Management RPCs
-- ============================================================

-- 1. Tasks List (paginated, filtered)
CREATE OR REPLACE FUNCTION public.get_admin_tasks_list(
  p_search text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_urgency text DEFAULT NULL,
  p_category_id uuid DEFAULT NULL,
  p_payment_status text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_is_active boolean DEFAULT NULL,
  p_visibility text DEFAULT NULL,
  p_limit int DEFAULT 20,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, title text, description text, status text, urgency text,
  budget_amount numeric, final_amount numeric, escrow_amount numeric,
  payment_status text, city text, visibility text, is_active boolean,
  offer_count int, view_count int, created_at timestamptz,
  client_id uuid, client_name text,
  assigned_tasker_id uuid, tasker_name text,
  category_id uuid, category_name text, category_icon text,
  total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();

  SELECT count(*) INTO v_total
  FROM tasks t
  LEFT JOIN categories c ON c.id = t.category_id
  WHERE (p_search IS NULL OR t.title ILIKE '%'||p_search||'%')
    AND (p_status IS NULL OR t.status::text = p_status)
    AND (p_urgency IS NULL OR t.urgency::text = p_urgency)
    AND (p_category_id IS NULL OR t.category_id = p_category_id)
    AND (p_payment_status IS NULL OR t.payment_status = p_payment_status)
    AND (p_city IS NULL OR t.city ILIKE '%'||p_city||'%')
    AND (p_is_active IS NULL OR t.is_active = p_is_active)
    AND (p_visibility IS NULL OR t.visibility = p_visibility);

  RETURN QUERY
  SELECT t.id, t.title, t.description, t.status::text, t.urgency::text,
    t.budget_amount, t.final_amount, t.escrow_amount,
    t.payment_status, t.city, t.visibility, t.is_active,
    t.offer_count, t.view_count, t.created_at,
    t.client_id, cp.full_name,
    t.assigned_tasker_id, tp.full_name,
    t.category_id, c.name, c.icon_name,
    v_total
  FROM tasks t
  LEFT JOIN profiles cp ON cp.id = t.client_id
  LEFT JOIN profiles tp ON tp.id = t.assigned_tasker_id
  LEFT JOIN categories c ON c.id = t.category_id
  WHERE (p_search IS NULL OR t.title ILIKE '%'||p_search||'%')
    AND (p_status IS NULL OR t.status::text = p_status)
    AND (p_urgency IS NULL OR t.urgency::text = p_urgency)
    AND (p_category_id IS NULL OR t.category_id = p_category_id)
    AND (p_payment_status IS NULL OR t.payment_status = p_payment_status)
    AND (p_city IS NULL OR t.city ILIKE '%'||p_city||'%')
    AND (p_is_active IS NULL OR t.is_active = p_is_active)
    AND (p_visibility IS NULL OR t.visibility = p_visibility)
  ORDER BY t.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

-- 2. Task Detail (single task with all related info)
CREATE OR REPLACE FUNCTION public.get_admin_task_detail(p_task_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result jsonb;
  v_media jsonb;
  v_offers jsonb;
  v_reports jsonb;
  v_conversation_id uuid;
BEGIN
  PERFORM require_admin();

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',tm.id,'url',tm.url,'media_type',tm.media_type,'sort_order',tm.sort_order
  ) ORDER BY tm.sort_order), '[]'::jsonb)
  INTO v_media FROM task_media tm WHERE tm.task_id = p_task_id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',o.id,'tasker_id',o.tasker_id,'tasker_name',tp.full_name,
    'tasker_image',tp.profile_image,'tasker_rating',tp.avg_rating,
    'offer_amount',o.offer_amount,'message',o.message,
    'status',o.status::text,'created_at',o.created_at,'responded_at',o.responded_at
  ) ORDER BY o.created_at DESC), '[]'::jsonb)
  INTO v_offers
  FROM task_offers o
  JOIN profiles tp ON tp.id = o.tasker_id
  WHERE o.task_id = p_task_id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',tr.id,'reporter_name',rp.full_name,'reason',tr.reason,
    'details',tr.details,'status',tr.status::text,'created_at',tr.created_at
  ) ORDER BY tr.created_at DESC), '[]'::jsonb)
  INTO v_reports
  FROM task_reports tr
  JOIN profiles rp ON rp.id = tr.reporter_id
  WHERE tr.task_id = p_task_id;

  SELECT cv.id INTO v_conversation_id FROM conversations cv WHERE cv.task_id = p_task_id LIMIT 1;

  SELECT jsonb_build_object(
    'id',t.id,'title',t.title,'description',t.description,
    'status',t.status::text,'urgency',t.urgency::text,
    'budget_amount',t.budget_amount,'final_amount',t.final_amount,
    'escrow_amount',t.escrow_amount,'currency',t.currency,
    'payment_status',t.payment_status,
    'address',t.address,'city',t.city,'latitude',t.latitude,'longitude',t.longitude,
    'is_flexible_schedule',t.is_flexible_schedule,'scheduled_at',t.scheduled_at,
    'estimated_duration',t.estimated_duration::text,
    'requires_tools',t.requires_tools,'tools_needed',t.tools_needed,
    'other_category',t.other_category,
    'is_active',t.is_active,'visibility',t.visibility,
    'view_count',t.view_count,'offer_count',t.offer_count,
    'expires_at',t.expires_at,'started_at',t.started_at,
    'completed_at',t.completed_at,'cancelled_at',t.cancelled_at,
    'cancellation_reason',t.cancellation_reason,
    'created_at',t.created_at,'updated_at',t.updated_at,
    'category_name',c.name,'category_icon',c.icon_name,
    'client', jsonb_build_object('id',cp.id,'full_name',cp.full_name,'profile_image',cp.profile_image,'avg_rating',cp.avg_rating,'role',cp.role),
    'tasker', CASE WHEN tp.id IS NOT NULL THEN jsonb_build_object('id',tp.id,'full_name',tp.full_name,'profile_image',tp.profile_image,'avg_rating',tp.avg_rating,'role',tp.role) ELSE NULL END,
    'media', v_media,
    'offers', v_offers,
    'reports', v_reports,
    'conversation_id', v_conversation_id
  ) INTO result
  FROM tasks t
  LEFT JOIN categories c ON c.id = t.category_id
  JOIN profiles cp ON cp.id = t.client_id
  LEFT JOIN profiles tp ON tp.id = t.assigned_tasker_id
  WHERE t.id = p_task_id;

  RETURN result;
END; $$;

-- 3. Map pins (open/active tasks with lat/lng)
CREATE OR REPLACE FUNCTION public.get_admin_map_tasks()
RETURNS TABLE(
  id uuid, title text, status text, category_name text, category_color text,
  latitude float8, longitude float8, budget_amount numeric, city text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT t.id, t.title, t.status::text, c.name, c.color_hex,
    t.latitude, t.longitude, t.budget_amount, t.city
  FROM tasks t
  LEFT JOIN categories c ON c.id = t.category_id
  WHERE t.status IN ('open','assigned','in_progress')
    AND t.is_active = true
    AND t.latitude IS NOT NULL AND t.longitude IS NOT NULL
    AND t.latitude != 0 AND t.longitude != 0;
END; $$;

-- 4. Categories list with task counts
CREATE OR REPLACE FUNCTION public.get_admin_categories()
RETURNS TABLE(
  id uuid, name text, icon_name text, color_hex text,
  is_active boolean, sort_order int, created_at timestamptz,
  task_count bigint, active_task_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
  SELECT c.id, c.name, c.icon_name, c.color_hex,
    c.is_active, c.sort_order, c.created_at,
    (SELECT count(*) FROM tasks t WHERE t.category_id = c.id),
    (SELECT count(*) FROM tasks t WHERE t.category_id = c.id AND t.status IN ('open','assigned','in_progress') AND t.is_active = true)
  FROM categories c
  ORDER BY c.sort_order, c.name;
END; $$;

-- 5. Category upsert
CREATE OR REPLACE FUNCTION public.admin_upsert_category(
  p_id uuid DEFAULT NULL,
  p_name text DEFAULT NULL,
  p_icon_name text DEFAULT NULL,
  p_color_hex text DEFAULT NULL,
  p_is_active boolean DEFAULT true,
  p_sort_order int DEFAULT 0
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid; v_cat_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  IF p_id IS NOT NULL THEN
    UPDATE categories SET
      name = COALESCE(p_name, name),
      icon_name = COALESCE(p_icon_name, icon_name),
      color_hex = COALESCE(p_color_hex, color_hex),
      is_active = p_is_active,
      sort_order = p_sort_order
    WHERE id = p_id
    RETURNING id INTO v_cat_id;

    INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
    VALUES(v_admin_id, 'update_category', 'categories', v_cat_id,
      jsonb_build_object('name',p_name,'icon_name',p_icon_name,'is_active',p_is_active));
  ELSE
    INSERT INTO categories(name, icon_name, color_hex, is_active, sort_order)
    VALUES(p_name, p_icon_name, p_color_hex, p_is_active, p_sort_order)
    RETURNING id INTO v_cat_id;

    INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
    VALUES(v_admin_id, 'create_category', 'categories', v_cat_id,
      jsonb_build_object('name',p_name));
  END IF;

  RETURN v_cat_id;
END; $$;

-- 6. Force cancel task (admin action)
CREATE OR REPLACE FUNCTION public.admin_force_cancel_task(
  p_task_id uuid, p_reason text
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid; v_before jsonb;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  SELECT jsonb_build_object('status',t.status::text,'payment_status',t.payment_status)
  INTO v_before FROM tasks t WHERE t.id = p_task_id;

  UPDATE tasks SET
    status = 'cancelled',
    cancelled_at = now(),
    cancellation_reason = p_reason,
    is_active = false
  WHERE id = p_task_id;

  INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, before_data, after_data, notes)
  VALUES(v_admin_id, 'force_cancel_task', 'tasks', p_task_id, v_before,
    jsonb_build_object('status','cancelled'), p_reason);
END; $$;
