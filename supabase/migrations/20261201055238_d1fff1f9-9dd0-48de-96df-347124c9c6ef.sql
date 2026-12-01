CREATE OR REPLACE FUNCTION public.get_user_referral_stats(p_user_id uuid)
RETURNS TABLE(paid_out_count integer, paid_out_amount numeric)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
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