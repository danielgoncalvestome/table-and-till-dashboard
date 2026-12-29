CREATE FUNCTION public.manual_unit_totals(_restaurant_id uuid, _since timestamptz)
RETURNS TABLE(dish_id uuid, qty bigint, name text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT e.dish_id, sum(e.qty), d.name
 FROM public.manual_unit_entries e JOIN public.dishes d ON d.id = e.dish_id
 WHERE e.restaurant_id = _restaurant_id AND e.sold_at >= _since AND e.sold_at <= now()
 GROUP BY e.dish_id, d.name ORDER BY e.dish_id;
$$;
REVOKE ALL ON FUNCTION public.manual_unit_totals(uuid,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manual_unit_totals(uuid,timestamptz) TO authenticated,service_role;