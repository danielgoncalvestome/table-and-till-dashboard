CREATE OR REPLACE FUNCTION public.venue_closed_dow(_hours jsonb) RETURNS integer[] LANGUAGE sql STABLE SET search_path=public AS $$
 WITH h AS (
  SELECT CASE WHEN jsonb_typeof(_hours) = 'array' THEN _hours
              WHEN jsonb_typeof(_hours) = 'object' THEN _hours->'entries'
              ELSE NULL END AS a
 )
 SELECT coalesce(
  (SELECT array_agg(d.dow ORDER BY d.dow)
   FROM h, (VALUES (0),(1),(2),(3),(4),(5),(6)) AS d(dow)
   WHERE jsonb_typeof(h.a) = 'array' AND jsonb_array_length(h.a) > 0
     AND NOT EXISTS (
       SELECT 1 FROM jsonb_array_elements(h.a) e
       WHERE jsonb_typeof(e->'days') = 'array'
         AND EXISTS (SELECT 1 FROM jsonb_array_elements(e->'days') x
                     WHERE x #>> '{}' ~ '^[1-7]$' AND (x #>> '{}')::int % 7 = d.dow))),
  '{}'::integer[]);
$$;