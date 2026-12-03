CREATE OR REPLACE FUNCTION public.public_place_order(_token text, _items jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE l record; it jsonb; d record; q int; note text; out_items jsonb := '[]'::jsonb; tot numeric := 0; new_id uuid; notes_on boolean;
BEGIN
  SELECT l2.restaurant_id, t.id AS table_id, t.label, r.order_options INTO l
    FROM public.table_links l2 JOIN public.dining_tables t ON t.id=l2.table_id JOIN public.restaurants r ON r.id=l2.restaurant_id
    WHERE l2.token=_token AND t.active AND r.orders_enabled AND public.has_orders_plan(r.id) AND public.is_public_restaurant(r.id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedidos indisponíveis'; END IF;
  IF jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items)=0 OR jsonb_array_length(_items)>40 THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
  IF (SELECT count(*) FROM public.table_orders WHERE table_id=l.table_id AND NOT cleared) >= 30 THEN RAISE EXCEPTION 'Demasiados pedidos'; END IF;
  notes_on := COALESCE((l.order_options->>'notes')::boolean, true);
  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    q := LEAST(GREATEST(COALESCE((it->>'qty')::int,1),1),50);
    SELECT id, name, COALESCE(promo_price, price) AS p INTO d FROM public.dishes
      WHERE id=(it->>'dish_id')::uuid AND restaurant_id=l.restaurant_id AND available AND NOT archived;
    IF NOT FOUND THEN RAISE EXCEPTION 'Produto indisponível'; END IF;
    note := CASE WHEN notes_on THEN left(btrim(COALESCE(it->>'note','')),200) ELSE '' END;
    out_items := out_items || jsonb_build_object('dish_id',d.id,'name',d.name,'price',d.p,'qty',q,'note',note);
    tot := tot + d.p*q;
  END LOOP;
  INSERT INTO public.table_orders(restaurant_id, table_id, table_label, items, total) VALUES (l.restaurant_id, l.table_id, l.label, out_items, tot) RETURNING id INTO new_id;
  RETURN new_id;
END $function$;

CREATE OR REPLACE FUNCTION public.staff_place_order(_table_id uuid, _items jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE t record; it jsonb; d record; q int; out_items jsonb := '[]'::jsonb; tot numeric := 0; new_id uuid;
BEGIN
  SELECT id, restaurant_id, label INTO t FROM public.dining_tables WHERE id=_table_id;
  IF NOT FOUND OR NOT public.is_member(t.restaurant_id) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items)=0 OR jsonb_array_length(_items)>60 THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    q := LEAST(GREATEST(COALESCE((it->>'qty')::int,1),1),99);
    SELECT id, name, COALESCE(promo_price, price) AS p INTO d FROM public.dishes
      WHERE id=(it->>'dish_id')::uuid AND restaurant_id=t.restaurant_id AND NOT archived;
    IF NOT FOUND THEN RAISE EXCEPTION 'Produto indisponível'; END IF;
    out_items := out_items || jsonb_build_object('dish_id',d.id,'name',d.name,'price',d.p,'qty',q,'note',left(btrim(COALESCE(it->>'note','')),200));
    tot := tot + d.p*q;
  END LOOP;
  INSERT INTO public.table_orders(restaurant_id, table_id, table_label, items, total) VALUES (t.restaurant_id, t.id, t.label, out_items, tot) RETURNING id INTO new_id;
  RETURN new_id;
END $function$;

UPDATE public.categories SET name = 'Produtos principais' WHERE id = '00000000-0000-4000-c000-000000000002' AND name = 'Pratos principais';