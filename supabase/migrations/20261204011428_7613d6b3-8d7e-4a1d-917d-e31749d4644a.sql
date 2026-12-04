CREATE TABLE public.layout_background_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text NOT NULL,
  title text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.layout_background_photos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.layout_background_photos TO authenticated;
GRANT ALL ON public.layout_background_photos TO service_role;
ALTER TABLE public.layout_background_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone views layout background photos" ON public.layout_background_photos FOR SELECT USING (true);
CREATE POLICY "Super admins add layout background photos" ON public.layout_background_photos FOR INSERT TO authenticated WITH CHECK (public.is_super_admin(auth.uid()));
CREATE POLICY "Super admins edit layout background photos" ON public.layout_background_photos FOR UPDATE TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));
CREATE POLICY "Super admins remove layout background photos" ON public.layout_background_photos FOR DELETE TO authenticated USING (public.is_super_admin(auth.uid()));
CREATE TRIGGER update_layout_background_photos_updated_at BEFORE UPDATE ON public.layout_background_photos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();