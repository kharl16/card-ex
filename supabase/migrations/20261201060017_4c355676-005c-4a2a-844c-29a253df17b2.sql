CREATE OR REPLACE FUNCTION public.can_view_resource(
  p_user_id uuid,
  p_visibility public.visibility_level,
  p_allowed_sites text[] DEFAULT NULL::text[]
)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_role resource_role;
  v_user_sites text[];
  v_lockdown boolean;
BEGIN
  IF auth.uid() IS NOT NULL AND p_user_id IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;

  v_role := get_resource_role(p_user_id);
  IF v_role = 'super_admin' OR is_super_admin(p_user_id) THEN
    RETURN true;
  END IF;

  SELECT COALESCE((value->>'enabled')::boolean, false)
  INTO v_lockdown
  FROM system_settings
  WHERE key = 'lockdown_mode';

  IF v_lockdown THEN
    IF p_visibility = 'public_members' AND v_role IN ('member', 'leader', 'admin') THEN
      RETURN true;
    ELSIF p_visibility = 'leaders_only' AND v_role IN ('leader', 'admin') THEN
      RETURN true;
    ELSIF p_visibility = 'admins_only' AND v_role = 'admin' THEN
      RETURN true;
    ELSE
      RETURN false;
    END IF;
  END IF;

  IF p_visibility = 'public_members' THEN
    NULL;
  ELSIF p_visibility = 'leaders_only' AND v_role NOT IN ('leader', 'admin', 'super_admin') THEN
    RETURN false;
  ELSIF p_visibility = 'admins_only' AND v_role NOT IN ('admin', 'super_admin') THEN
    RETURN false;
  ELSIF p_visibility = 'super_admin_only' THEN
    RETURN false;
  END IF;

  IF p_allowed_sites IS NOT NULL AND array_length(p_allowed_sites, 1) > 0 THEN
    IF v_role IN ('admin', 'super_admin') THEN
      RETURN true;
    END IF;
    SELECT assigned_sites INTO v_user_sites
    FROM resource_user_roles
    WHERE user_id = p_user_id;
    IF v_user_sites IS NULL OR array_length(v_user_sites, 1) = 0 THEN
      RETURN false;
    END IF;
    RETURN v_user_sites && p_allowed_sites;
  END IF;

  RETURN true;
END;
$function$;