ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS hours jsonb;
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS holiday_hours jsonb;
CREATE OR REPLACE FUNCTION public.reschedule_reservation(_id uuid, _start timestamptz, _end timestamptz, _table_id uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE x public.reservations; re public.restaurants;
BEGIN
  SELECT * INTO x FROM public.reservations WHERE id = _id;
  IF x.id IS NULL OR NOT public.is_member(x.restaurant_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _start IS NULL OR _end IS NULL OR NOT isfinite(_start) OR NOT isfinite(_end) OR _end <= _start OR _end - _start > interval '12 hours' THEN RAISE EXCEPTION 'invalid'; END IF;
  SELECT * INTO re FROM public.restaurants WHERE id = x.restaurant_id FOR UPDATE;
  SELECT * INTO x FROM public.reservations WHERE id = _id FOR UPDATE;
  IF _table_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.dining_tables WHERE id = _table_id AND restaurant_id = x.restaurant_id AND active) THEN RAISE EXCEPTION 'forbidden'; END IF;
    IF EXISTS (SELECT 1 FROM public.dining_tables WHERE id = _table_id AND (x.party > max_seats OR x.party < min_seats)) THEN RAISE EXCEPTION 'capacity'; END IF;
    IF x.status IN ('pending','confirmed','seated') AND EXISTS (SELECT 1 FROM public.reservations r WHERE r.table_id = _table_id AND r.id <> _id AND r.status IN ('pending','confirmed','seated')
      AND r.starts_at < _end + make_interval(mins => re.buffer_minutes) AND r.ends_at + make_interval(mins => re.buffer_minutes) > _start) THEN
      RAISE EXCEPTION 'table_busy';
    END IF;
  END IF;
  UPDATE public.reservations SET starts_at = _start, ends_at = _end, table_id = _table_id, updated_at = now() WHERE id = _id;
END $$;
REVOKE EXECUTE ON FUNCTION public.reschedule_reservation(uuid, timestamptz, timestamptz, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reschedule_reservation(uuid, timestamptz, timestamptz, uuid) TO authenticated, service_role;