ALTER TABLE public.restaurants ADD COLUMN booking_rules jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.restaurants ADD COLUMN booking_require_confirmation boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN public.restaurants.booking_rules IS 'Optional booking constraints. Missing keys mean no constraint; no automatic numeric/time defaults.';
COMMENT ON COLUMN public.restaurants.booking_open IS 'DEPRECATED: replaced by booking_rules.open';
COMMENT ON COLUMN public.restaurants.booking_close IS 'DEPRECATED: replaced by booking_rules.close';
COMMENT ON COLUMN public.restaurants.meal_minutes IS 'DEPRECATED: replaced by booking_rules.duration';
COMMENT ON COLUMN public.restaurants.buffer_minutes IS 'DEPRECATED: replaced by booking_rules.buffer';
COMMENT ON COLUMN public.restaurants.min_notice_minutes IS 'DEPRECATED: replaced by booking_rules.notice';
COMMENT ON COLUMN public.restaurants.max_days_ahead IS 'DEPRECATED: replaced by booking_rules.advance';
COMMENT ON COLUMN public.restaurants.late_tolerance_minutes IS 'DEPRECATED: replaced by booking_rules.tolerance';
COMMENT ON COLUMN public.restaurants.closed_days IS 'DEPRECATED: replaced by booking_rules.closed_days';
CREATE FUNCTION public.validate_booking_rules() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE k text; v numeric;
BEGIN
 IF jsonb_typeof(NEW.booking_rules)<>'object' THEN RAISE EXCEPTION 'invalid'; END IF;
 FOREACH k IN ARRAY ARRAY['duration','buffer','notice','advance','tolerance'] LOOP
  IF NEW.booking_rules ? k THEN
   v := (NEW.booking_rules->>k)::numeric;
   IF v IS NULL OR v < 0 OR v <> trunc(v) OR v > 2147483647 OR (k='duration' AND v=0) THEN RAISE EXCEPTION 'invalid'; END IF;
  END IF;
 END LOOP;
 IF NEW.booking_rules ? 'timezone' AND NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=NEW.booking_rules->>'timezone') THEN RAISE EXCEPTION 'invalid_timezone'; END IF;
 IF NEW.booking_rules ? 'open' THEN PERFORM (NEW.booking_rules->>'open')::time; END IF;
 IF NEW.booking_rules ? 'close' THEN PERFORM (NEW.booking_rules->>'close')::time; END IF;
 IF NEW.booking_rules ? 'open' AND NEW.booking_rules ? 'close' AND (NEW.booking_rules->>'open')::time > (NEW.booking_rules->>'close')::time THEN RAISE EXCEPTION 'invalid_hours'; END IF;
 IF NEW.booking_rules ? 'closed_days' THEN
  IF jsonb_typeof(NEW.booking_rules->'closed_days') <> 'array' THEN RAISE EXCEPTION 'invalid'; END IF;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements_text(NEW.booking_rules->'closed_days') d WHERE d::int NOT BETWEEN 0 AND 6) THEN RAISE EXCEPTION 'invalid'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_booking_rules BEFORE INSERT OR UPDATE OF booking_rules ON public.restaurants FOR EACH ROW EXECUTE FUNCTION public.validate_booking_rules();
CREATE FUNCTION public.booking_end(_start timestamptz, _rules jsonb, _timezone text) RETURNS timestamptz LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT CASE WHEN _rules ? 'duration' THEN _start + make_interval(mins=>(_rules->>'duration')::int)
 ELSE (((_start AT TIME ZONE _timezone)::date + 1)::timestamp AT TIME ZONE _timezone) END
$$;
CREATE FUNCTION public.booking_allowed(_start timestamptz, _rules jsonb, _timezone text) RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT _start >= now()
 AND (NOT (_rules ? 'notice') OR _start >= now()+make_interval(mins=>(_rules->>'notice')::int))
 AND (NOT (_rules ? 'advance') OR _start <= now()+make_interval(days=>(_rules->>'advance')::int))
 AND (NOT (_rules ? 'open') OR (_start AT TIME ZONE _timezone)::time >= (_rules->>'open')::time)
 AND (NOT (_rules ? 'close') OR (_start AT TIME ZONE _timezone)::time <= (_rules->>'close')::time)
 AND NOT coalesce((_rules->'closed_days') @> to_jsonb(ARRAY[extract(dow FROM _start AT TIME ZONE _timezone)::int]),false)
$$;
CREATE OR REPLACE FUNCTION public.find_free_table(_restaurant_id uuid, _start timestamptz, _end timestamptz, _party integer, _online_only boolean, _exclude uuid DEFAULT NULL) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT t.id FROM public.dining_tables t LEFT JOIN public.zones z ON z.id=t.zone_id
 WHERE t.restaurant_id=_restaurant_id AND t.active AND t.max_seats>=_party AND t.min_seats<=_party AND (z.id IS NULL OR z.active) AND (NOT _online_only OR (t.online AND (z.id IS NULL OR z.online)))
 AND NOT EXISTS(SELECT 1 FROM public.reservations r JOIN public.restaurants re ON re.id=_restaurant_id
 WHERE r.table_id=t.id AND r.status IN ('pending','confirmed','seated') AND (_exclude IS NULL OR r.id<>_exclude)
 AND r.starts_at<_end+make_interval(mins=>coalesce((re.booking_rules->>'buffer')::int,0)) AND r.ends_at+make_interval(mins=>coalesce((re.booking_rules->>'buffer')::int,0))>_start)
 ORDER BY t.seats-_party,t.max_seats,t.position LIMIT 1
$$;
CREATE OR REPLACE FUNCTION public.public_slots(_slug text, _date date, _party integer) RETURNS TABLE(slot text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; m int; st timestamptz; tz text;
BEGIN
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND booking_enabled AND public.is_public_restaurant(id);
 IF re.id IS NULL OR _date IS NULL OR _party IS NULL OR _party<1 OR _party>30 THEN RETURN; END IF;
 tz:=coalesce(re.booking_rules->>'timezone',re.timezone);
 FOR m IN 0..47 LOOP
  st:=(_date::timestamp+make_interval(mins=>m*30)) AT TIME ZONE tz;
  IF public.booking_allowed(st,re.booking_rules,tz) AND public.find_free_table(re.id,st,public.booking_end(st,re.booking_rules,tz),_party,true) IS NOT NULL THEN slot:=to_char((_date::timestamp+make_interval(mins=>m*30)),'HH24:MI'); RETURN NEXT; END IF;
 END LOOP;
END $$;
CREATE OR REPLACE FUNCTION public.public_book(_slug text, _date date, _time text, _party integer, _name text, _phone text, _email text, _notes text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; st timestamptz; en timestamptz; tz text; t uuid; result uuid;
BEGIN
 IF length(trim(coalesce(_name,'')))<2 OR length(_name)>100 OR length(coalesce(_phone,''))>30 OR length(coalesce(_email,''))>200 OR length(coalesce(_notes,''))>500 OR _date IS NULL OR _time IS NULL OR _party IS NULL THEN RAISE EXCEPTION 'invalid'; END IF;
 IF trim(coalesce(_phone,''))='' AND trim(coalesce(_email,''))='' THEN RAISE EXCEPTION 'contact_required'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND booking_enabled AND public.is_public_restaurant(id) FOR UPDATE;
 IF re.id IS NULL OR _party<1 OR _party>30 THEN RAISE EXCEPTION 'unavailable'; END IF;
 tz:=coalesce(re.booking_rules->>'timezone',re.timezone); st:=(_date+_time::time) AT TIME ZONE tz;
 IF NOT public.booking_allowed(st,re.booking_rules,tz) THEN RAISE EXCEPTION 'unavailable'; END IF;
 en:=public.booking_end(st,re.booking_rules,tz); t:=public.find_free_table(re.id,st,en,_party,true);
 IF t IS NULL THEN RAISE EXCEPTION 'unavailable'; END IF;
 INSERT INTO public.reservations(restaurant_id,table_id,starts_at,ends_at,party,name,phone,email,notes,source,status)
 VALUES(re.id,t,st,en,_party,trim(_name),_phone,_email,_notes,'online',CASE WHEN re.booking_require_confirmation THEN 'pending' ELSE 'confirmed' END) RETURNING id INTO result;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.public_booking_info(_slug text) RETURNS TABLE(name text,logo_url text,primary_color text,background_color text,max_days_ahead integer,closed_days integer[],timezone text,booking_design jsonb) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT r.name,r.logo_url,r.primary_color,r.background_color,(r.booking_rules->>'advance')::int,ARRAY(SELECT d::int FROM jsonb_array_elements_text(coalesce(r.booking_rules->'closed_days','[]'::jsonb)) d),coalesce(r.booking_rules->>'timezone',r.timezone),r.booking_design || jsonb_build_object('require_confirmation',r.booking_require_confirmation)
 FROM public.restaurants r WHERE r.slug=_slug AND r.booking_enabled AND public.is_public_restaurant(r.id)
$$;
CREATE OR REPLACE FUNCTION public.staff_book(_restaurant_id uuid,_start timestamptz,_party integer,_name text,_phone text,_email text,_notes text,_table_id uuid DEFAULT NULL,_source text DEFAULT 'staff') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; en timestamptz; t uuid; result uuid; b int;
BEGIN
 IF NOT public.is_member(_restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=_restaurant_id FOR UPDATE;
 IF re.id IS NULL OR _start IS NULL OR NOT isfinite(_start) OR _party IS NULL OR _party<1 THEN RAISE EXCEPTION 'invalid'; END IF;
 en:=public.booking_end(_start,re.booking_rules,coalesce(re.booking_rules->>'timezone',re.timezone)); b:=coalesce((re.booking_rules->>'buffer')::int,0);
 IF _table_id IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM public.dining_tables WHERE id=_table_id AND restaurant_id=re.id AND active AND _party BETWEEN min_seats AND max_seats) THEN RAISE EXCEPTION 'capacity'; END IF;
  IF EXISTS(SELECT 1 FROM public.reservations WHERE table_id=_table_id AND status IN ('pending','confirmed','seated') AND starts_at<en+make_interval(mins=>b) AND ends_at+make_interval(mins=>b)>_start) THEN RAISE EXCEPTION 'table_busy'; END IF;
  t:=_table_id;
 ELSE t:=public.find_free_table(re.id,_start,en,_party,false); END IF;
 INSERT INTO public.reservations(restaurant_id,table_id,starts_at,ends_at,party,name,phone,email,notes,source,status) VALUES(re.id,t,_start,en,_party,_name,_phone,_email,_notes,coalesce(_source,'staff'),'confirmed') RETURNING id INTO result;
 RETURN result;
END $$;
CREATE FUNCTION public.review_reservation(_id uuid,_accept boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
  t:=public.find_free_table(re.id,x.starts_at,x.ends_at,x.party,false,x.id);
  IF t IS NULL THEN RAISE EXCEPTION 'unavailable'; END IF;
  UPDATE public.reservations SET status='confirmed',table_id=t,updated_at=now() WHERE id=_id;
 ELSE UPDATE public.reservations SET status='cancelled',updated_at=now() WHERE id=_id; END IF;
END $$;
REVOKE ALL ON FUNCTION public.review_reservation(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_reservation(uuid,boolean) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.reschedule_reservation(_id uuid, _start timestamptz, _end timestamptz, _table_id uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE x public.reservations; re public.restaurants; b int;
BEGIN
 SELECT * INTO x FROM public.reservations WHERE id=_id;
 IF x.id IS NULL OR NOT public.is_member(x.restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _start IS NULL OR _end IS NULL OR NOT isfinite(_start) OR NOT isfinite(_end) OR _end<=_start THEN RAISE EXCEPTION 'invalid'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=x.restaurant_id FOR UPDATE;
 SELECT * INTO x FROM public.reservations WHERE id=_id FOR UPDATE;
 b:=coalesce((re.booking_rules->>'buffer')::int,0);
 IF _table_id IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM public.dining_tables WHERE id=_table_id AND restaurant_id=x.restaurant_id AND active) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF EXISTS(SELECT 1 FROM public.dining_tables WHERE id=_table_id AND (x.party>max_seats OR x.party<min_seats)) THEN RAISE EXCEPTION 'capacity'; END IF;
  IF x.status IN ('pending','confirmed','seated') AND EXISTS(SELECT 1 FROM public.reservations r WHERE r.table_id=_table_id AND r.id<>_id AND r.status IN ('pending','confirmed','seated') AND r.starts_at<_end+make_interval(mins=>b) AND r.ends_at+make_interval(mins=>b)>_start) THEN RAISE EXCEPTION 'table_busy'; END IF;
 END IF;
 UPDATE public.reservations SET starts_at=_start,ends_at=_end,table_id=_table_id,updated_at=now() WHERE id=_id;
END $$;
CREATE OR REPLACE FUNCTION public.move_reservation(_id uuid,_table_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE x public.reservations; re public.restaurants; b int;
BEGIN
 SELECT * INTO x FROM public.reservations WHERE id=_id;
 IF x.id IS NULL OR NOT public.is_member(x.restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE id=x.restaurant_id FOR UPDATE;
 SELECT * INTO x FROM public.reservations WHERE id=_id FOR UPDATE;
 b:=coalesce((re.booking_rules->>'buffer')::int,0);
 IF NOT EXISTS(SELECT 1 FROM public.dining_tables WHERE id=_table_id AND restaurant_id=x.restaurant_id AND active AND x.party BETWEEN min_seats AND max_seats) THEN RAISE EXCEPTION 'capacity'; END IF;
 IF EXISTS(SELECT 1 FROM public.reservations r WHERE r.table_id=_table_id AND r.id<>_id AND r.status IN ('pending','confirmed','seated') AND r.starts_at<x.ends_at+make_interval(mins=>b) AND r.ends_at+make_interval(mins=>b)>x.starts_at) THEN RAISE EXCEPTION 'table_busy'; END IF;
 UPDATE public.reservations SET table_id=_table_id,updated_at=now() WHERE id=_id;
END $$;