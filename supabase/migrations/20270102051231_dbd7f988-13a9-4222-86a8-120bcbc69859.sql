CREATE OR REPLACE FUNCTION public.is_paid_member(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid() OR public.is_super_admin(auth.uid()))
    AND (public.is_super_admin(_user_id) OR (
      EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND status = 'active'::public.account_status)
      AND EXISTS (SELECT 1 FROM public.cards WHERE user_id = _user_id
        AND (is_paid = true OR (trial_ends_at IS NOT NULL AND trial_ends_at > now())))));
$fn$;
CREATE POLICY "Exclude guest sessions" ON public.free_access_email_log AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT (auth.jwt()->>'is_anonymous')::boolean) IS NOT TRUE)
WITH CHECK ((SELECT (auth.jwt()->>'is_anonymous')::boolean) IS NOT TRUE);
CREATE POLICY "Exclude guest sessions" ON public.global_cover_photos AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT (auth.jwt()->>'is_anonymous')::boolean) IS NOT TRUE)
WITH CHECK ((SELECT (auth.jwt()->>'is_anonymous')::boolean) IS NOT TRUE);
CREATE POLICY "Exclude guest sessions" ON public.global_videos AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT (auth.jwt()->>'is_anonymous')::boolean) IS NOT TRUE)
WITH CHECK ((SELECT (auth.jwt()->>'is_anonymous')::boolean) IS NOT TRUE);