CREATE TABLE public.venue_alerts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
 created_by uuid NOT NULL DEFAULT auth.uid(),
 message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 500),
 scheduled_at timestamptz NOT NULL,
 cancelled boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.venue_alerts TO authenticated;
GRANT ALL ON public.venue_alerts TO service_role;
ALTER TABLE public.venue_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read venue alerts" ON public.venue_alerts FOR SELECT TO authenticated USING (public.is_member(restaurant_id));
CREATE POLICY "authorized create venue alerts" ON public.venue_alerts FOR INSERT TO authenticated WITH CHECK (created_by=auth.uid() AND (public.is_owner(restaurant_id) OR public.has_perm(restaurant_id,'settings')));
CREATE POLICY "authorized update venue alerts" ON public.venue_alerts FOR UPDATE TO authenticated USING (public.is_owner(restaurant_id) OR public.has_perm(restaurant_id,'settings')) WITH CHECK (public.is_owner(restaurant_id) OR public.has_perm(restaurant_id,'settings'));
CREATE INDEX venue_alerts_schedule ON public.venue_alerts(restaurant_id,scheduled_at) WHERE NOT cancelled;
CREATE FUNCTION public.validate_venue_alert() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' AND NEW.scheduled_at <= now() THEN RAISE EXCEPTION 'Choose a future alert time'; END IF;
 IF TG_OP='UPDATE' AND (NEW.restaurant_id IS DISTINCT FROM OLD.restaurant_id OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at OR NEW.message IS DISTINCT FROM OLD.message) THEN RAISE EXCEPTION 'Only alert cancellation can be changed'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_venue_alert BEFORE INSERT OR UPDATE ON public.venue_alerts FOR EACH ROW EXECUTE FUNCTION public.validate_venue_alert();
CREATE TABLE public.venue_alert_reads (
 alert_id uuid NOT NULL REFERENCES public.venue_alerts(id) ON DELETE CASCADE,
 user_id uuid NOT NULL DEFAULT auth.uid(),
 read_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(alert_id,user_id)
);
GRANT SELECT ON public.venue_alert_reads TO authenticated;
GRANT ALL ON public.venue_alert_reads TO service_role;
ALTER TABLE public.venue_alert_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own venue alert receipts" ON public.venue_alert_reads FOR SELECT TO authenticated USING (user_id=auth.uid() AND EXISTS (SELECT 1 FROM public.venue_alerts a WHERE a.id=alert_id AND public.is_member(a.restaurant_id)));
CREATE FUNCTION public.claim_venue_alert(_alert_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE inserted integer;
BEGIN
 IF auth.uid() IS NULL THEN RETURN false; END IF;
 INSERT INTO public.venue_alert_reads(alert_id,user_id)
 SELECT a.id,auth.uid() FROM public.venue_alerts a
 WHERE a.id=_alert_id AND NOT a.cancelled AND a.scheduled_at<=now() AND public.is_member(a.restaurant_id)
 ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS inserted=ROW_COUNT;
 RETURN inserted>0;
END $$;
REVOKE ALL ON FUNCTION public.claim_venue_alert(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_venue_alert(uuid) TO authenticated,service_role;
CREATE TABLE public.venue_notification_preferences (
 restaurant_id uuid PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
 intelligence_enabled boolean NOT NULL DEFAULT true,
 statistics_enabled boolean NOT NULL DEFAULT true
);
GRANT SELECT,INSERT,UPDATE ON public.venue_notification_preferences TO authenticated;
GRANT ALL ON public.venue_notification_preferences TO service_role;
ALTER TABLE public.venue_notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read notification preferences" ON public.venue_notification_preferences FOR SELECT TO authenticated USING (public.is_member(restaurant_id));
CREATE POLICY "authorized insert notification preferences" ON public.venue_notification_preferences FOR INSERT TO authenticated WITH CHECK (public.is_owner(restaurant_id) OR public.has_perm(restaurant_id,'settings'));
CREATE POLICY "authorized update notification preferences" ON public.venue_notification_preferences FOR UPDATE TO authenticated USING (public.is_owner(restaurant_id) OR public.has_perm(restaurant_id,'settings')) WITH CHECK (public.is_owner(restaurant_id) OR public.has_perm(restaurant_id,'settings'));
ALTER PUBLICATION supabase_realtime ADD TABLE public.venue_alerts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.venue_notification_preferences;