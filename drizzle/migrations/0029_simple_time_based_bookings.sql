ALTER TABLE public.restaurants ADD COLUMN booking_simple_mode boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.restaurants.booking_simple_mode IS 'Time-only booking mode: no table assignment or capacity constraints; independent of room display res_mode.';
CREATE OR REPLACE FUNCTION public.public_slots(_slug text, _date date, _party integer) RETURNS TABLE(slot text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; m int; st timestamptz; tz text;
BEGIN
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND booking_enabled AND public.is_public_restaurant(id);
 IF re.id IS NULL OR _date IS NULL OR _party IS NULL OR _party<1 OR (NOT re.booking_simple_mode AND _party>30) THEN RETURN; END IF;
 tz:=coalesce(re.booking_rules->>'timezone',re.timezone);
 FOR m IN 0..47 LOOP
  st:=(_date::timestamp+make_interval(mins=>m*30)) AT TIME ZONE tz;
  IF public.booking_allowed(st,re.booking_rules,tz) AND (re.booking_simple_mode OR public.find_free_table(re.id,st,public.booking_end(st,re.booking_rules,tz),_party,true) IS NOT NULL) THEN slot:=to_char((_date::timestamp+make_interval(mins=>m*30)),'HH24:MI'); RETURN NEXT; END IF;
 END LOOP;
END $$;
CREATE OR REPLACE FUNCTION public.public_book(_slug text, _date date, _time text, _party integer, _name text, _phone text, _email text, _notes text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; st timestamptz; en timestamptz; tz text; t uuid; result uuid;
BEGIN
 IF length(trim(coalesce(_name,'')))<2 OR length(_name)>100 OR length(coalesce(_phone,''))>30 OR length(coalesce(_email,''))>200 OR length(coalesce(_notes,''))>500 OR _date IS NULL OR _time IS NULL OR _party IS NULL THEN RAISE EXCEPTION 'invalid'; END IF;
 IF trim(coalesce(_phone,''))='' AND trim(coalesce(_email,''))='' THEN RAISE EXCEPTION 'contact_required'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND booking_enabled AND public.is_public_restaurant(id) FOR UPDATE;
 IF re.id IS NULL OR _party<1 OR (NOT re.booking_simple_mode AND _party>30) THEN RAISE EXCEPTION 'unavailable'; END IF;
 tz:=coalesce(re.booking_rules->>'timezone',re.timezone); st:=(_date+_time::time) AT TIME ZONE tz;
 IF NOT public.booking_allowed(st,re.booking_rules,tz) THEN RAISE EXCEPTION 'unavailable'; END IF;
 en:=public.booking_end(st,re.booking_rules,tz);
 IF NOT re.booking_simple_mode THEN
  t:=public.find_free_table(re.id,st,en,_party,true);
  IF t IS NULL THEN RAISE EXCEPTION 'unavailable'; END IF;
 END IF;
 INSERT INTO public.reservations(restaurant_id,table_id,starts_at,ends_at,party,name,phone,email,notes,source,status)
 VALUES(re.id,t,st,en,_party,trim(_name),_phone,_email,_notes,'online',CASE WHEN re.booking_require_confirmation THEN 'pending' ELSE 'confirmed' END) RETURNING id INTO result;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.public_booking_info(_slug text) RETURNS TABLE(name text,logo_url text,primary_color text,background_color text,max_days_ahead integer,closed_days integer[],timezone text,booking_design jsonb) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT r.name,r.logo_url,r.primary_color,r.background_color,(r.booking_rules->>'advance')::int,ARRAY(SELECT d::int FROM jsonb_array_elements_text(coalesce(r.booking_rules->'closed_days','[]'::jsonb)) d),coalesce(r.booking_rules->>'timezone',r.timezone),coalesce(r.booking_design,'{}'::jsonb) || jsonb_build_object('require_confirmation',r.booking_require_confirmation,'simple_mode',r.booking_simple_mode)
 FROM public.restaurants r WHERE r.slug=_slug AND r.booking_enabled AND public.is_public_restaurant(r.id)
$$;
CREATE OR REPLACE FUNCTION public.staff_book(_restaurant_id uuid,_start timestamptz,_party integer,_name text,_phone text,_email text,_notes text,_table_id uuid DEFAULT NULL,_source text DEFAULT 'staff') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; en timestamptz; t uuid; result uuid; b int;
BEGIN
 IF NOT public.is_member(_restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=_restaurant_id FOR UPDATE;
 IF re.id IS NULL OR _start IS NULL OR NOT isfinite(_start) OR _party IS NULL OR _party<1 THEN RAISE EXCEPTION 'invalid'; END IF;
 en:=public.booking_end(_start,re.booking_rules,coalesce(re.booking_rules->>'timezone',re.timezone)); b:=coalesce((re.booking_rules->>'buffer')::int,0);
 IF NOT re.booking_simple_mode THEN
  IF _table_id IS NOT NULL THEN
   IF NOT EXISTS(SELECT 1 FROM public.dining_tables WHERE id=_table_id AND restaurant_id=re.id AND active AND _party BETWEEN min_seats AND max_seats) THEN RAISE EXCEPTION 'capacity'; END IF;
   IF EXISTS(SELECT 1 FROM public.reservations WHERE table_id=_table_id AND status IN ('pending','confirmed','seated') AND starts_at<en+make_interval(mins=>b) AND ends_at+make_interval(mins=>b)>_start) THEN RAISE EXCEPTION 'table_busy'; END IF;
   t:=_table_id;
  ELSE t:=public.find_free_table(re.id,_start,en,_party,false); END IF;
 END IF;
 INSERT INTO public.reservations(restaurant_id,table_id,starts_at,ends_at,party,name,phone,email,notes,source,status) VALUES(re.id,t,_start,en,_party,_name,_phone,_email,_notes,coalesce(_source,'staff'),'confirmed') RETURNING id INTO result;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.review_reservation(_id uuid,_accept boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE x public.reservations; re public.restaurants; t uuid;
BEGIN
 SELECT * INTO x FROM public.reservations WHERE id=_id;
 IF x.id IS NULL OR NOT public.is_member(x.restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=x.restaurant_id FOR UPDATE;
 SELECT * INTO x FROM public.reservations WHERE id=_id FOR UPDATE;
 IF x.status<>'pending' THEN RAISE EXCEPTION 'already_reviewed'; END IF;
 IF _accept IS NULL THEN RAISE EXCEPTION 'invalid'; END IF;
 IF _accept THEN
  IF x.starts_at<now() THEN RAISE EXCEPTION 'reservation_past'; END IF;
  IF NOT re.booking_simple_mode THEN
   t:=public.find_free_table(re.id,x.starts_at,x.ends_at,x.party,false,x.id);
   IF t IS NULL THEN RAISE EXCEPTION 'unavailable'; END IF;
  END IF;
  UPDATE public.reservations SET status='confirmed',table_id=t,updated_at=now() WHERE id=_id;
 ELSE UPDATE public.reservations SET status='cancelled',updated_at=now() WHERE id=_id; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.reschedule_reservation(_id uuid, _start timestamptz, _end timestamptz, _table_id uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE x public.reservations; re public.restaurants; b int; target uuid;
BEGIN
 SELECT * INTO x FROM public.reservations WHERE id=_id;
 IF x.id IS NULL OR NOT public.is_member(x.restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _start IS NULL OR _end IS NULL OR NOT isfinite(_start) OR NOT isfinite(_end) OR _end<=_start THEN RAISE EXCEPTION 'invalid'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=x.restaurant_id FOR UPDATE;
 SELECT * INTO x FROM public.reservations WHERE id=_id FOR UPDATE;
 b:=coalesce((re.booking_rules->>'buffer')::int,0); target:=CASE WHEN re.booking_simple_mode THEN NULL ELSE _table_id END;
 IF target IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM public.dining_tables WHERE id=target AND restaurant_id=x.restaurant_id AND active) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF EXISTS(SELECT 1 FROM public.dining_tables WHERE id=target AND (x.party>max_seats OR x.party<min_seats)) THEN RAISE EXCEPTION 'capacity'; END IF;
  IF x.status IN ('pending','confirmed','seated') AND EXISTS(SELECT 1 FROM public.reservations r WHERE r.table_id=target AND r.id<>_id AND r.status IN ('pending','confirmed','seated') AND r.starts_at<_end+make_interval(mins=>b) AND r.ends_at+make_interval(mins=>b)>_start) THEN RAISE EXCEPTION 'table_busy'; END IF;
 END IF;
 UPDATE public.reservations SET starts_at=_start,ends_at=_end,table_id=target,updated_at=now() WHERE id=_id;
END $$;
CREATE OR REPLACE FUNCTION public.move_reservation(_id uuid,_table_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE x public.reservations; re public.restaurants; b int;
BEGIN
 SELECT * INTO x FROM public.reservations WHERE id=_id;
 IF x.id IS NULL OR NOT public.is_member(x.restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=x.restaurant_id FOR UPDATE;
 SELECT * INTO x FROM public.reservations WHERE id=_id FOR UPDATE;
 IF re.booking_simple_mode THEN RAISE EXCEPTION 'simple_booking_mode'; END IF;
 b:=coalesce((re.booking_rules->>'buffer')::int,0);
 IF NOT EXISTS(SELECT 1 FROM public.dining_tables WHERE id=_table_id AND restaurant_id=x.restaurant_id AND active AND x.party BETWEEN min_seats AND max_seats) THEN RAISE EXCEPTION 'capacity'; END IF;
 IF EXISTS(SELECT 1 FROM public.reservations r WHERE r.table_id=_table_id AND r.id<>_id AND r.status IN ('pending','confirmed','seated') AND r.starts_at<x.ends_at+make_interval(mins=>b) AND r.ends_at+make_interval(mins=>b)>x.starts_at) THEN RAISE EXCEPTION 'table_busy'; END IF;
 UPDATE public.reservations SET table_id=_table_id,updated_at=now() WHERE id=_id;
END $$;