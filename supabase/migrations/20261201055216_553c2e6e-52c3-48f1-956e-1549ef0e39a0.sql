DO $$
DECLARE
  p record;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND 'public' = ANY(roles)
      AND cmd <> 'SELECT'
      AND policyname NOT IN (
        'Anyone can create appointments',
        'Anyone can insert leads for actual card owner',
        'Deny client inserts on card_events',
        'Service role only access'
      )
  LOOP
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated', p.policyname, p.schemaname, p.tablename);
  END LOOP;

  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND 'public' = ANY(roles)
      AND cmd = 'SELECT'
      AND policyname IN (
        'Members can view IAM Files',
        'Authenticated can view ambassadors',
        'Card owners can view analytics',
        'Admin read app settings',
        'Users view their own audit log',
        'Card owners can view appointments',
        'Card owners can view events',
        'Authenticated users can view active plans',
        'Users can view accessible templates',
        'Users view their own approval requests',
        'Authenticated can view directory',
        'Authenticated can view files',
        'Authenticated can view links',
        'Members can view their own memberships',
        'Users can view their own notifications',
        'Members can view their organizations',
        'Users can view own payment sessions',
        'Users can view own payments',
        'Users can view their own profile',
        'Users can view own referrals',
        'Users can view own events',
        'Authenticated can view folders',
        'Users can view own role',
        'Super admins can view audit log',
        'Admins can read settings',
        'Authenticated can view training folders',
        'Authenticated can view active trainings',
        'Users view their own trusted devices',
        'Users can view own roles',
        'Authenticated can view ways'
      )
  LOOP
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.can_publish(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.can_view_resource(uuid, public.visibility_level, text[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.current_user_company_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.default_company_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_account_status(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_resource_role(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_referral_stats(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_device_trusted(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_kharl_super_admin(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_permanent_super_admin(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_user_referral_stats(p_user_id uuid)
RETURNS TABLE(paid_out_count integer, paid_out_amount numeric)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS DISTINCT FROM p_user_id AND NOT COALESCE(public.is_super_admin(auth.uid()), false) THEN
    RAISE EXCEPTION 'You can only view your own referral totals' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(COUNT(*) FILTER (WHERE r.status IN ('pending','qualified','paid_out')), 0)::int,
    COALESCE(SUM(COALESCE(r.commission_amount, cp.profit, 0)) FILTER (WHERE r.status IN ('pending','qualified','paid_out')), 0)::numeric
  FROM public.referrals r
  LEFT JOIN public.card_plans cp ON cp.id = r.plan_id
  WHERE r.referrer_user_id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_user_referral_stats(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_referral_stats(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_card_referral_stats(p_card_id uuid)
RETURNS TABLE(paid_out_count integer, paid_out_amount numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(COUNT(*) FILTER (WHERE r.status IN ('pending','qualified','paid_out')), 0)::int,
    COALESCE(SUM(COALESCE(r.commission_amount, cp.profit, 0)) FILTER (WHERE r.status IN ('pending','qualified','paid_out')), 0)::numeric
  FROM public.cards c
  LEFT JOIN public.referrals r ON r.referrer_user_id = c.user_id
  LEFT JOIN public.card_plans cp ON cp.id = r.plan_id
  WHERE c.id = p_card_id
    AND c.is_published = true
    AND (
      COALESCE(c.show_referral_earnings, false)
      OR c.user_id = auth.uid()
      OR public.is_super_admin(auth.uid())
    );
$$;

GRANT EXECUTE ON FUNCTION public.get_card_referral_stats(uuid) TO anon, authenticated, service_role;