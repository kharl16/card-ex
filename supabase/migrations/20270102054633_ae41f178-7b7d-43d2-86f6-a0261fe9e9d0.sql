-- 1. Role checks answer only about the caller, unless the caller is a super admin or a
--    trusted server/database job. CASE (not OR) keeps the mutual lookup from recursing.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT (CASE
      WHEN _user_id IS DISTINCT FROM auth.uid()
       AND COALESCE(auth.role(), '') IN ('anon', 'authenticated')
      THEN public.is_super_admin(auth.uid())
      ELSE true
    END)
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$fn$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT (CASE
      WHEN _user_id IS DISTINCT FROM auth.uid()
       AND COALESCE(auth.role(), '') IN ('anon', 'authenticated')
      THEN public.is_super_admin(auth.uid())
      ELSE true
    END)
    AND (public.is_permanent_super_admin(_user_id)
      OR (public.has_role(_user_id, 'admin') AND NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = _user_id AND status IN ('suspended'::public.account_status, 'inactive'::public.account_status))))
$fn$;

-- 2. One published card per member, also when an existing card is published.
CREATE OR REPLACE FUNCTION public.enforce_single_published_card()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
BEGIN
  IF NEW.is_published IS NOT TRUE THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.is_published IS TRUE AND OLD.user_id IS NOT DISTINCT FROM NEW.user_id THEN
    RETURN NEW;
  END IF;
  IF public.is_super_admin(NEW.user_id)
     OR (auth.uid() IS NOT NULL AND public.is_super_admin(auth.uid())) THEN
    RETURN NEW;
  END IF;
  -- Two publishes at the same moment must not both pass.
  PERFORM pg_advisory_xact_lock(hashtextextended('publish:' || NEW.user_id::text, 0));
  IF EXISTS (SELECT 1 FROM public.cards WHERE user_id = NEW.user_id AND is_published AND id <> NEW.id) THEN
    RAISE EXCEPTION 'You can only have one published card. Please unpublish your existing card first.'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION public.enforce_single_published_card() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_single_published_card ON public.cards;
CREATE TRIGGER enforce_single_published_card BEFORE INSERT OR UPDATE ON public.cards
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_published_card();

-- 3. The visit-event limit (10 per visitor per card per hour) is counted in one step,
--    so simultaneous requests can no longer slip past it.
CREATE OR REPLACE FUNCTION public.consume_card_event_slot(_ip_hash text, _card_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  INSERT INTO public.rate_limits AS r (ip_hash, card_id, event_count, window_start, updated_at)
  VALUES (_ip_hash, _card_id, 1, now(), now())
  ON CONFLICT (ip_hash, card_id) DO UPDATE SET
    event_count = CASE WHEN r.window_start < now() - interval '1 hour' THEN 1 ELSE LEAST(r.event_count + 1, 11) END,
    window_start = CASE WHEN r.window_start < now() - interval '1 hour' THEN now() ELSE r.window_start END,
    updated_at = now()
  RETURNING r.event_count <= 10
$fn$;
REVOKE ALL ON FUNCTION public.consume_card_event_slot(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_card_event_slot(text, uuid) TO service_role;

-- 4. Only the scheduled job can start the free-access emails: each run carries a
--    one-time token that expires after 10 minutes, so no long-lived secret is stored.
CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE IF NOT EXISTS private.job_tokens (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.job_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.job_tokens FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_job_token(_token uuid, _job text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $fn$
  WITH used AS (
    DELETE FROM private.job_tokens
    WHERE token = _token AND job = _job AND created_at > now() - interval '10 minutes'
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM used)
$fn$;
REVOKE ALL ON FUNCTION public.consume_job_token(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_job_token(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION private.run_free_access_email_job()
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE v_token uuid; v_request bigint;
  -- Publishable (anon) key: already shipped to every browser.
  v_key constant text := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxvcm93cG91aHBqanhlbWJ2d3lpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2NzQ5MDAsImV4cCI6MjA3ODI1MDkwMH0.UNGqjitdE64q2Wm25yLTQsQCf2avGRdZC9IWy4fLIQ8';
BEGIN
  DELETE FROM private.job_tokens WHERE created_at < now() - interval '1 day';
  INSERT INTO private.job_tokens (job) VALUES ('send-free-access-emails') RETURNING token INTO v_token;
  SELECT net.http_post(
    url := 'https://lorowpouhpjjxembvwyi.supabase.co/functions/v1/send-free-access-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', v_key,
      'Authorization', 'Bearer ' || v_key, 'x-job-token', v_token::text),
    body := '{}'::jsonb
  ) INTO v_request;
  RETURN v_request;
END
$fn$;
REVOKE ALL ON FUNCTION private.run_free_access_email_job() FROM PUBLIC, anon, authenticated;

SELECT cron.schedule('send-free-access-emails', '5 * * * *', 'SELECT private.run_free_access_email_job();');