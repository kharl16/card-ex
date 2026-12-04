DROP POLICY "Anyone views layout background photos" ON public.layout_background_photos;
REVOKE SELECT ON public.layout_background_photos FROM anon;
CREATE POLICY "Super admins view layout background photos" ON public.layout_background_photos FOR SELECT TO authenticated USING (public.is_super_admin(auth.uid()));