-- Lightweight cross-entity search for the persistent admin header.
CREATE OR REPLACE FUNCTION public.get_admin_global_search(
  p_search text,
  p_limit int DEFAULT 8
)
RETURNS TABLE(
  entity_type text,
  entity_id uuid,
  title text,
  subtitle text,
  path text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM require_admin();

  IF p_search IS NULL OR length(trim(p_search)) < 2 THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH matches AS (
    SELECT
      'user'::text AS entity_type,
      p.id AS entity_id,
      COALESCE(p.full_name, 'Unnamed user')::text AS title,
      concat_ws(' · ', au.email::text, p.phone, p.role)::text AS subtitle,
      ('/users/' || p.id::text)::text AS path,
      p.created_at AS sort_date,
      1 AS priority
    FROM profiles p
    JOIN auth.users au ON au.id = p.id
    WHERE p.full_name ILIKE '%' || trim(p_search) || '%'
      OR au.email::text ILIKE '%' || trim(p_search) || '%'
      OR p.phone ILIKE '%' || trim(p_search) || '%'
      OR p.id::text = trim(p_search)

    UNION ALL

    SELECT
      'task'::text,
      t.id,
      t.title::text,
      concat_ws(' · ', t.status::text, t.city, t.budget_amount::text || ' ' || t.currency::text)::text,
      ('/tasks/' || t.id::text)::text,
      t.created_at,
      2
    FROM tasks t
    WHERE t.title ILIKE '%' || trim(p_search) || '%'
      OR t.description ILIKE '%' || trim(p_search) || '%'
      OR t.city ILIKE '%' || trim(p_search) || '%'
      OR t.id::text = trim(p_search)
  )
  SELECT m.entity_type, m.entity_id, m.title, m.subtitle, m.path
  FROM matches m
  ORDER BY m.priority, m.sort_date DESC
  LIMIT GREATEST(1, LEAST(p_limit, 20));
END;
$$;

