ALTER POLICY "Anyone can read overrides for published cards or owner" ON public.card_global_image_overrides USING (
  EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = card_global_image_overrides.card_id)
  OR EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_global_image_overrides.card_id AND c.user_id = auth.uid())
  OR public.is_super_admin(auth.uid()));

ALTER POLICY "Anyone can read package overrides for published cards or owner" ON public.card_global_package_overrides USING (
  EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = card_global_package_overrides.card_id)
  OR EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_global_package_overrides.card_id AND c.user_id = auth.uid())
  OR public.is_super_admin(auth.uid()));

ALTER POLICY "Anyone can read testimony overrides for published cards or owne" ON public.card_global_testimony_overrides USING (
  EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = card_global_testimony_overrides.card_id)
  OR EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_global_testimony_overrides.card_id AND c.user_id = auth.uid())
  OR public.is_super_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.get_booked_appointment_slots(p_card_id uuid, p_date date)
RETURNS TABLE(appointment_time text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT a.appointment_time
  FROM public.card_appointments a
  WHERE a.card_id = p_card_id
    AND a.appointment_date = p_date
    AND a.status IN ('pending', 'confirmed')
    AND EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = p_card_id);
$fn$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT public.is_permanent_super_admin(_user_id)
    OR (public.has_role(_user_id, 'admin') AND NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = _user_id AND status IN ('suspended'::public.account_status, 'inactive'::public.account_status)));
$fn$;