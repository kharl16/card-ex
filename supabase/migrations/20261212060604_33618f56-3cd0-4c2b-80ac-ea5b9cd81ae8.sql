ALTER TABLE public.card_appointments ADD COLUMN IF NOT EXISTS owner_notified_at timestamptz;
CREATE OR REPLACE FUNCTION public.protect_appointment_notified() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN NEW.owner_notified_at := NULL;
    ELSE NEW.owner_notified_at := OLD.owner_notified_at; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_appointment_notified BEFORE INSERT OR UPDATE ON public.card_appointments FOR EACH ROW EXECUTE FUNCTION public.protect_appointment_notified();