CREATE TABLE public.card_availability_settings (
card_id uuid PRIMARY KEY REFERENCES public.cards(id) ON DELETE CASCADE,
booking_enabled boolean NOT NULL DEFAULT true,
working_days jsonb NOT NULL DEFAULT '["monday","tuesday","wednesday","thursday","friday"]'::jsonb,
start_time text NOT NULL DEFAULT '09:00',
end_time text NOT NULL DEFAULT '17:00',
meeting_duration_minutes integer NOT NULL DEFAULT 30,
buffer_minutes integer NOT NULL DEFAULT 15,
meeting_purposes jsonb NOT NULL DEFAULT '["General Meeting","Product Demo","Consultation","Follow-up"]'::jsonb,
created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.card_availability_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.card_availability_settings TO authenticated;
GRANT ALL ON public.card_availability_settings TO service_role;
ALTER TABLE public.card_availability_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage only their own card schedule" ON public.card_availability_settings FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_id AND c.user_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_id AND c.user_id = auth.uid()));
CREATE POLICY "Visitors read public card schedules" ON public.card_availability_settings FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.cards_public c WHERE c.id = card_id));
CREATE POLICY "Exclude guest sessions" ON public.card_availability_settings AS RESTRICTIVE FOR ALL TO authenticated USING (coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false) WITH CHECK (coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false);
CREATE TRIGGER update_card_availability_settings_updated_at BEFORE UPDATE ON public.card_availability_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.card_availability_settings (card_id, booking_enabled, working_days, start_time, end_time, meeting_duration_minutes, buffer_minutes, meeting_purposes)
SELECT c.id, a.booking_enabled, a.working_days, a.start_time, a.end_time, a.meeting_duration_minutes, a.buffer_minutes, a.meeting_purposes FROM public.cards c JOIN public.availability_settings a ON a.user_id = c.user_id;