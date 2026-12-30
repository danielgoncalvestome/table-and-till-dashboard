CREATE OR REPLACE FUNCTION public.venue_plan(_restaurant_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN r.is_demo THEN 'restaurant'
    WHEN NOT EXISTS (SELECT 1 FROM public.account_subscriptions s WHERE s.user_id = r.created_by AND s.environment = 'live')
      THEN CASE WHEN r.trial_ends_at IS NULL OR r.trial_ends_at > now() THEN 'restaurant' END
    ELSE (
      SELECT CASE max(CASE s.price_id WHEN 'menutap_reservas_monthly' THEN 3 WHEN 'crumb_takeaway_monthly' THEN 2 ELSE 1 END)
        WHEN 3 THEN 'restaurant' WHEN 2 THEN 'takeaway' WHEN 1 THEN 'menu' END
      FROM public.account_subscriptions s
      WHERE s.user_id = r.created_by AND s.environment = 'live'
        AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
          OR (s.status = 'canceled' AND s.current_period_end > now()))
    )
  END
  FROM public.restaurants r WHERE r.id = _restaurant_id
$$;
REVOKE ALL ON FUNCTION public.venue_plan(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.venue_plan(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.has_orders_plan(_restaurant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(public.venue_plan(_restaurant_id) = 'restaurant', false)
$$;
COMMENT ON FUNCTION public.has_orders_plan(uuid) IS 'Restaurante plan: bookings, tables, table orders and team.';

CREATE OR REPLACE FUNCTION public.has_takeaway_plan(_restaurant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(public.venue_plan(_restaurant_id) IN ('takeaway','restaurant'), false)
$$;
REVOKE ALL ON FUNCTION public.has_takeaway_plan(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_takeaway_plan(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.venue_plans(_ids uuid[])
RETURNS TABLE(restaurant_id uuid, plan text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT r.id, public.venue_plan(r.id) FROM public.restaurants r
  WHERE r.id = ANY(_ids) AND (r.created_by = auth.uid() OR public.is_member(r.id))
$$;
REVOKE ALL ON FUNCTION public.venue_plans(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.venue_plans(uuid[]) TO authenticated, service_role;

DO $do$
DECLARE def text; changed text; f record;
BEGIN
  FOR f IN SELECT * FROM (VALUES
    ('public.public_slots(text,date,integer)'::regprocedure, 'public.is_public_restaurant(id)', 'public.is_public_restaurant(id) AND public.has_orders_plan(id)'),
    ('public.public_book(text,date,text,integer,text,text,text,text)'::regprocedure, 'public.is_public_restaurant(id)', 'public.is_public_restaurant(id) AND public.has_orders_plan(id)'),
    ('public.public_booking_info(text)'::regprocedure, 'public.is_public_restaurant(r.id)', 'public.is_public_restaurant(r.id) AND public.has_orders_plan(r.id)'),
    ('public.public_takeaway_info(text)'::regprocedure, 'public.has_orders_plan(r.id)', 'public.has_takeaway_plan(r.id)'),
    ('public.public_place_takeaway(text,jsonb,text,text,uuid)'::regprocedure, 'public.has_orders_plan(id)', 'public.has_takeaway_plan(id)')
  ) AS v(fn, old, new) LOOP
    def := pg_get_functiondef(f.fn);
    changed := replace(def, f.old, f.new);
    IF changed = def THEN RAISE EXCEPTION 'plan check not applied to %', f.fn; END IF;
    EXECUTE changed;
  END LOOP;
END $do$;

CREATE OR REPLACE FUNCTION public.require_plan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ok boolean;
BEGIN
  IF TG_TABLE_NAME = 'table_orders' THEN
    IF to_jsonb(NEW)->>'order_type' = 'takeaway' THEN ok := public.has_takeaway_plan(NEW.restaurant_id);
    ELSE ok := public.has_orders_plan(NEW.restaurant_id); END IF;
  ELSE ok := public.has_orders_plan(NEW.restaurant_id); END IF;
  IF NOT ok THEN RAISE EXCEPTION 'Esta função não está incluída no plano atual do espaço'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.require_plan() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER require_plan_orders BEFORE INSERT ON public.table_orders FOR EACH ROW EXECUTE FUNCTION public.require_plan();
CREATE TRIGGER require_plan_reservations BEFORE INSERT ON public.reservations FOR EACH ROW EXECUTE FUNCTION public.require_plan();