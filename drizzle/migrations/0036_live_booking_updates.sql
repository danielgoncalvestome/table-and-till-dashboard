CREATE OR REPLACE FUNCTION public.broadcast_booking_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  booking_slug text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    FOR booking_slug IN
      SELECT DISTINCT r.slug
      FROM (
        SELECT restaurant_id FROM new_rows
        UNION
        SELECT restaurant_id FROM old_rows
      ) AS changed
      JOIN public.restaurants AS r ON r.id = changed.restaurant_id
    LOOP
      PERFORM realtime.send('{}'::jsonb, 'booking_changed', 'booking:' || booking_slug, true);
    END LOOP;
  ELSIF TG_OP = 'INSERT' THEN
    FOR booking_slug IN
      SELECT DISTINCT r.slug
      FROM new_rows AS changed
      JOIN public.restaurants AS r ON r.id = changed.restaurant_id
    LOOP
      PERFORM realtime.send('{}'::jsonb, 'booking_changed', 'booking:' || booking_slug, true);
    END LOOP;
  ELSE
    FOR booking_slug IN
      SELECT DISTINCT r.slug
      FROM old_rows AS changed
      JOIN public.restaurants AS r ON r.id = changed.restaurant_id
    LOOP
      PERFORM realtime.send('{}'::jsonb, 'booking_changed', 'booking:' || booking_slug, true);
    END LOOP;
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.broadcast_restaurant_booking_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  booking_slug text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    FOR booking_slug IN
      SELECT DISTINCT slug FROM new_rows
      UNION
      SELECT DISTINCT slug FROM old_rows
    LOOP
      PERFORM realtime.send('{}'::jsonb, 'booking_changed', 'booking:' || booking_slug, true);
    END LOOP;
  ELSIF TG_OP = 'INSERT' THEN
    FOR booking_slug IN SELECT DISTINCT slug FROM new_rows LOOP
      PERFORM realtime.send('{}'::jsonb, 'booking_changed', 'booking:' || booking_slug, true);
    END LOOP;
  ELSE
    FOR booking_slug IN SELECT DISTINCT slug FROM old_rows LOOP
      PERFORM realtime.send('{}'::jsonb, 'booking_changed', 'booking:' || booking_slug, true);
    END LOOP;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.broadcast_booking_change() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.broadcast_restaurant_booking_change() FROM public, anon, authenticated;

CREATE TRIGGER reservations_booking_live_insert AFTER INSERT ON public.reservations REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER reservations_booking_live_update AFTER UPDATE ON public.reservations REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER reservations_booking_live_delete AFTER DELETE ON public.reservations REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER waitlist_booking_live_insert AFTER INSERT ON public.waitlist REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER waitlist_booking_live_update AFTER UPDATE ON public.waitlist REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER waitlist_booking_live_delete AFTER DELETE ON public.waitlist REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER dining_tables_booking_live_insert AFTER INSERT ON public.dining_tables REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER dining_tables_booking_live_update AFTER UPDATE ON public.dining_tables REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER dining_tables_booking_live_delete AFTER DELETE ON public.dining_tables REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER zones_booking_live_insert AFTER INSERT ON public.zones REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER zones_booking_live_update AFTER UPDATE ON public.zones REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER zones_booking_live_delete AFTER DELETE ON public.zones REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_booking_change();
CREATE TRIGGER restaurants_booking_live_insert AFTER INSERT ON public.restaurants REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_restaurant_booking_change();
CREATE TRIGGER restaurants_booking_live_update AFTER UPDATE ON public.restaurants REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_restaurant_booking_change();
CREATE TRIGGER restaurants_booking_live_delete AFTER DELETE ON public.restaurants REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_restaurant_booking_change();

CREATE POLICY "booking_broadcast_access"
ON realtime.messages
FOR SELECT
TO anon, authenticated
USING (
  realtime.topic() LIKE 'booking:%'
  AND EXISTS (
    SELECT 1
    FROM public.restaurants AS r
    WHERE r.slug = substr(realtime.topic(), 9)
      AND (public.is_public_restaurant(r.id) OR public.is_member(r.id))
  )
);

COMMENT ON FUNCTION public.broadcast_booking_change() IS 'Sends a data-free private booking-change doorbell once per restaurant and statement.';
COMMENT ON FUNCTION public.broadcast_restaurant_booking_change() IS 'Sends a data-free private booking-change doorbell for restaurant booking settings and public access changes.';