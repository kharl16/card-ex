CREATE TABLE public.free_access_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  card_id uuid,
  kind text NOT NULL,
  recipient text,
  resend_id text UNIQUE,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'sent',
  error text,
  sent_at timestamptz NOT NULL DEFAULT now(),
  status_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX free_access_email_log_sent_at_idx ON public.free_access_email_log (sent_at DESC);
GRANT SELECT ON public.free_access_email_log TO authenticated;
GRANT ALL ON public.free_access_email_log TO service_role;
ALTER TABLE public.free_access_email_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admins can view email delivery log"
  ON public.free_access_email_log FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));