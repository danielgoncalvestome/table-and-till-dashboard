CREATE TABLE public.venue_email_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  target_all boolean NOT NULL DEFAULT true,
  restaurant_ids uuid[] NOT NULL DEFAULT '{}',
  sent_count integer NOT NULL DEFAULT 0,
  skipped_count integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX venue_email_notices_created_at_idx ON public.venue_email_notices (created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.venue_email_notices TO authenticated;
GRANT ALL ON public.venue_email_notices TO service_role;
ALTER TABLE public.venue_email_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage venue email notices" ON public.venue_email_notices FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));