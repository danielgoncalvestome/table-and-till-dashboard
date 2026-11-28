ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS postal_code text, ADD COLUMN IF NOT EXISTS city text;
CREATE TABLE public.admin_venue_records (
 restaurant_id uuid PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
 notes text NOT NULL DEFAULT '', needs_review boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_venue_records TO authenticated;
GRANT ALL ON public.admin_venue_records TO service_role;
ALTER TABLE public.admin_venue_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_only ON public.admin_venue_records FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.admin_venue_usernames() RETURNS TABLE(user_id uuid, username text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN QUERY SELECT p.id, p.username FROM public.profiles p WHERE EXISTS(SELECT 1 FROM public.restaurants r WHERE r.created_by=p.id);
END $$;
REVOKE ALL ON FUNCTION public.admin_venue_usernames() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_venue_usernames() TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_create_missing_table_links(_restaurant_id uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM 1 FROM public.restaurants WHERE id=_restaurant_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Space not found'; END IF;
 INSERT INTO public.table_links(restaurant_id, table_id)
 SELECT _restaurant_id,t.id FROM public.dining_tables t WHERE t.restaurant_id=_restaurant_id AND t.active AND NOT EXISTS(SELECT 1 FROM public.table_links l WHERE l.table_id=t.id AND l.restaurant_id=_restaurant_id);
 GET DIAGNOSTICS n = ROW_COUNT;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.admin_create_missing_table_links(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_missing_table_links(uuid) TO authenticated;