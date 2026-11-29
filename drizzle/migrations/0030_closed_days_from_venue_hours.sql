CREATE OR REPLACE FUNCTION public.venue_closed_dow(_hours jsonb) RETURNS integer[] LANGUAGE sql STABLE SET search_path=public AS $$
 WITH h AS (
  SELECT CASE WHEN jsonb_typeof(_hours) = 'array' THEN _hours
              WHEN jsonb_typeof(_hours) = 'object' THEN _hours->'entries'
              ELSE NULL END AS a
 )
 SELECT coalesce(
  (SELECT array_agg(d.dow ORDER BY d.dow)
   FROM h, (VALUES (0),(1),(2),(3),(4),(5),(6)) AS d(dow)
   WHERE jsonb_typeof(h.a) = 'array'
     AND NOT EXISTS (
       SELECT 1 FROM jsonb_array_elements(h.a) e
       WHERE jsonb_typeof(e->'days') = 'array'
         AND EXISTS (SELECT 1 FROM jsonb_array_elements(e->'days') x
                     WHERE x #>> '{}' ~ '^[1-7]$' AND (x #>> '{}')::int % 7 = d.dow))),
  '{}'::integer[]);
$$;
DROP FUNCTION IF EXISTS public.booking_allowed(timestamptz, jsonb, text);
CREATE OR REPLACE FUNCTION public.booking_allowed(_start timestamptz, _rules jsonb, _timezone text, _hours jsonb) RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT _start >= now()
 AND (NOT (_rules ? 'notice') OR _start >= now()+make_interval(mins=>(_rules->>'notice')::int))
 AND (NOT (_rules ? 'advance') OR _start <= now()+make_interval(days=>(_rules->>'advance')::int))
 AND (NOT (_rules ? 'open') OR (_start AT TIME ZONE _timezone)::time >= (_rules->>'open')::time)
 AND (NOT (_rules ? 'close') OR (_start AT TIME ZONE _timezone)::time <= (_rules->>'close')::time)
 AND NOT public.venue_closed_dow(_hours) @> ARRAY[extract(dow FROM _start AT TIME ZONE _timezone)::int]
$$;
CREATE OR REPLACE FUNCTION public.public_slots(_slug text, _date date, _party integer) RETURNS TABLE(slot text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE re public.restaurants; m int; st timestamptz; tz text;
BEGIN
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND booking_enabled AND public.is_public_restaurant(id);
 IF re.id IS NULL OR _date IS NULL OR _party IS NULL OR _party<1 OR (NOT re.booking_simple_mode AND _party>30) THEN RETURN; END IF;
 tz:=coalesce(re.booking_rules->>'timezone',re.timezone);
 FOR m IN 0..47 LOOP
  st:=(_date::timestamp+make_interval(mins=>m*30)) AT TIME ZONE tz;
  IF public.booking_allowed(st,re.booking_rules,tz,re.hours) AND (re.booking_simple_mode OR public.find_free_table(re.id,st,public.booking_end(st,re.booking_rules,tz),_party,true) IS NOT NULL) THEN slot:=to_char((_date::timestamp+make_interval(mins=>m*30)),'HH24:MI'); RETURN NEXT; END IF;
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
 IF NOT public.booking_allowed(st,re.booking_rules,tz,re.hours) THEN RAISE EXCEPTION 'unavailable'; END IF;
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
 SELECT r.name,r.logo_url,r.primary_color,r.background_color,(r.booking_rules->>'advance')::int,public.venue_closed_dow(r.hours),coalesce(r.booking_rules->>'timezone',r.timezone),coalesce(r.booking_design,'{}'::jsonb) || jsonb_build_object('require_confirmation',r.booking_require_confirmation,'simple_mode',r.booking_simple_mode)
 FROM public.restaurants r WHERE r.slug=_slug AND r.booking_enabled AND public.is_public_restaurant(r.id)
$$;