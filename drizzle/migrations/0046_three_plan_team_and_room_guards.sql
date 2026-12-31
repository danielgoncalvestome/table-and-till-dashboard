CREATE OR REPLACE FUNCTION public.is_member(_restaurant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT EXISTS(SELECT 1 FROM public.restaurant_members m WHERE m.restaurant_id=_restaurant_id AND m.user_id=auth.uid()
   AND (m.role='owner' OR public.has_orders_plan(_restaurant_id))) OR public.has_role(auth.uid(),'admin')
$$;
CREATE OR REPLACE FUNCTION public.has_perm(_restaurant_id uuid, _perm text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT EXISTS(SELECT 1 FROM public.restaurant_members m WHERE m.restaurant_id=_restaurant_id AND m.user_id=auth.uid()
   AND (m.role='owner' OR public.has_orders_plan(_restaurant_id))
   AND (m.role IN ('owner','manager') OR coalesce((m.permissions->>_perm)::boolean,false)))
$$;
CREATE OR REPLACE FUNCTION public.is_owner(_restaurant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT EXISTS(SELECT 1 FROM public.restaurant_members m WHERE m.restaurant_id=_restaurant_id AND m.user_id=auth.uid()
   AND (m.role='owner' OR (m.role='manager' AND public.has_orders_plan(_restaurant_id)))) OR public.has_role(auth.uid(),'admin')
$$;
CREATE OR REPLACE FUNCTION public.require_restaurant_plan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF TG_TABLE_NAME='restaurant_members' AND NEW.role='owner' THEN RETURN NEW; END IF;
 IF NOT public.has_orders_plan(NEW.restaurant_id) AND NOT public.has_role(auth.uid(),'admin') THEN
   RAISE EXCEPTION 'Esta função está incluída no plano Restaurante';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.require_restaurant_plan() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER require_restaurant_tables BEFORE INSERT OR UPDATE ON public.dining_tables FOR EACH ROW EXECUTE FUNCTION public.require_restaurant_plan();
CREATE TRIGGER require_restaurant_zones BEFORE INSERT OR UPDATE ON public.zones FOR EACH ROW EXECUTE FUNCTION public.require_restaurant_plan();
CREATE TRIGGER require_restaurant_members BEFORE INSERT OR UPDATE ON public.restaurant_members FOR EACH ROW EXECUTE FUNCTION public.require_restaurant_plan();
CREATE TRIGGER require_restaurant_events BEFORE INSERT OR UPDATE ON public.calendar_events FOR EACH ROW EXECUTE FUNCTION public.require_restaurant_plan();
CREATE TRIGGER require_restaurant_waitlist BEFORE INSERT OR UPDATE ON public.waitlist FOR EACH ROW EXECUTE FUNCTION public.require_restaurant_plan();
CREATE OR REPLACE FUNCTION public.public_table_orders(_token text)
RETURNS TABLE(id uuid, items jsonb, total numeric, status text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT o.id,o.items,o.total,o.status,o.created_at FROM public.table_orders o
 JOIN public.table_links l ON l.table_id=o.table_id AND l.restaurant_id=o.restaurant_id
 WHERE l.token=_token AND NOT o.cleared AND public.has_orders_plan(o.restaurant_id) AND public.is_public_restaurant(o.restaurant_id)
 ORDER BY o.created_at
$$;