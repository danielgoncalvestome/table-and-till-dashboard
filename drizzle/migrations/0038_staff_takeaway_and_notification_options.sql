CREATE OR REPLACE FUNCTION public.staff_place_takeaway(_restaurant_id uuid, _items jsonb, _name text DEFAULT NULL, _phone text DEFAULT NULL)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE it jsonb; d record; q int; out_items jsonb := '[]'::jsonb; tot numeric := 0; new_id uuid;
  nm text := nullif(left(btrim(coalesce(_name,'')),100),'');
  ph text := nullif(left(btrim(coalesce(_phone,'')),30),'');
BEGIN
  IF auth.uid() IS NULL OR _restaurant_id IS NULL OR NOT public.is_member(_restaurant_id) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF ph IS NOT NULL AND ph !~ '^[+0-9 ()-]+$' THEN RAISE EXCEPTION 'Telefone inválido'; END IF;
  IF _items IS NULL OR jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items)=0 OR jsonb_array_length(_items)>60 THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    q := LEAST(GREATEST(COALESCE((it->>'qty')::int,1),1),99);
    SELECT id, name, COALESCE(promo_price, price) AS p INTO d FROM public.dishes
      WHERE id=(it->>'dish_id')::uuid AND restaurant_id=_restaurant_id AND NOT archived;
    IF NOT FOUND THEN RAISE EXCEPTION 'Produto indisponível'; END IF;
    out_items := out_items || jsonb_build_object('dish_id',d.id,'name',d.name,'price',d.p,'qty',q,'note',left(btrim(COALESCE(it->>'note','')),200));
    tot := tot + d.p*q;
  END LOOP;
  INSERT INTO public.table_orders(restaurant_id, table_id, table_label, order_type, customer_name, customer_phone, items, total)
  VALUES (_restaurant_id, NULL, 'Take-away', 'takeaway', nm, ph, out_items, tot) RETURNING id INTO new_id;
  RETURN new_id;
END $function$;

REVOKE ALL ON FUNCTION public.staff_place_takeaway(uuid, jsonb, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_place_takeaway(uuid, jsonb, text, text) TO authenticated, service_role;

ALTER TABLE public.venue_notification_preferences ADD COLUMN options jsonb NOT NULL DEFAULT '{}'::jsonb;
COMMENT ON COLUMN public.venue_notification_preferences.options IS 'Per-event and presentation preferences; absent keys preserve enabled defaults.';