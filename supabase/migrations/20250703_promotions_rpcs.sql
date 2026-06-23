-- ============================================================
-- Phase 10: Promotions
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_admin_promotions(
  p_search text DEFAULT NULL,
  p_is_active boolean DEFAULT NULL,
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid, title text, subtitle text, tag text, category text,
  promo_type text, discount_percentage numeric,
  gradient_start text, gradient_end text,
  is_active boolean, starts_at timestamptz, expires_at timestamptz,
  created_at timestamptz, is_expired boolean, total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total bigint;
BEGIN
  PERFORM require_admin();
  SELECT count(*) INTO v_total FROM promotions p
  WHERE (p_search IS NULL OR p.title ILIKE '%'||p_search||'%' OR p.tag ILIKE '%'||p_search||'%')
    AND (p_is_active IS NULL OR p.is_active = p_is_active);

  RETURN QUERY
  SELECT p.id, p.title, p.subtitle, p.tag, p.category,
    p.promo_type::text, p.discount_percentage,
    p.gradient_start, p.gradient_end,
    p.is_active, p.starts_at, p.expires_at, p.created_at,
    (p.is_active AND p.expires_at IS NOT NULL AND p.expires_at < now()),
    v_total
  FROM promotions p
  WHERE (p_search IS NULL OR p.title ILIKE '%'||p_search||'%' OR p.tag ILIKE '%'||p_search||'%')
    AND (p_is_active IS NULL OR p.is_active = p_is_active)
  ORDER BY p.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_upsert_promotion(
  p_id uuid DEFAULT NULL,
  p_title text DEFAULT NULL,
  p_subtitle text DEFAULT NULL,
  p_tag text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_promo_type text DEFAULT 'trending',
  p_discount_percentage numeric DEFAULT NULL,
  p_gradient_start text DEFAULT NULL,
  p_gradient_end text DEFAULT NULL,
  p_is_active boolean DEFAULT true,
  p_starts_at timestamptz DEFAULT NULL,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_admin_id uuid; v_promo_id uuid;
BEGIN
  PERFORM require_admin();
  SELECT id INTO v_admin_id FROM admin_users WHERE auth_user_id = auth.uid();

  IF p_id IS NOT NULL THEN
    UPDATE promotions SET
      title = COALESCE(p_title, title), subtitle = p_subtitle,
      tag = p_tag, category = p_category,
      promo_type = COALESCE(p_promo_type, promo_type::text)::promo_type,
      discount_percentage = p_discount_percentage,
      gradient_start = p_gradient_start, gradient_end = p_gradient_end,
      is_active = p_is_active, starts_at = p_starts_at, expires_at = p_expires_at
    WHERE id = p_id RETURNING id INTO v_promo_id;

    INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
    VALUES(v_admin_id, 'update_promotion', 'promotions', v_promo_id, jsonb_build_object('title', p_title, 'is_active', p_is_active));
  ELSE
    INSERT INTO promotions(title, subtitle, tag, category, promo_type, discount_percentage,
      gradient_start, gradient_end, is_active, starts_at, expires_at)
    VALUES(p_title, p_subtitle, p_tag, p_category, COALESCE(p_promo_type,'trending')::promo_type,
      p_discount_percentage, p_gradient_start, p_gradient_end, p_is_active, p_starts_at, p_expires_at)
    RETURNING id INTO v_promo_id;

    INSERT INTO admin_audit_log(admin_id, action, target_table, target_id, after_data)
    VALUES(v_admin_id, 'create_promotion', 'promotions', v_promo_id, jsonb_build_object('title', p_title));
  END IF;

  RETURN v_promo_id;
END; $$;
