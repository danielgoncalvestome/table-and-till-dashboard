ALTER TABLE public.restaurants ADD COLUMN takeaway_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.table_orders ADD COLUMN order_type text NOT NULL DEFAULT 'table', ADD COLUMN customer_name text, ADD COLUMN customer_phone text, ADD COLUMN tracking_token uuid;
ALTER TABLE public.table_orders ADD CONSTRAINT table_orders_order_type CHECK (order_type IN ('table','takeaway'));
CREATE UNIQUE INDEX table_orders_tracking_token_idx ON public.table_orders(tracking_token) WHERE tracking_token IS NOT NULL;
CREATE OR REPLACE FUNCTION public.public_takeaway_info(_slug text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS(SELECT 1 FROM public.restaurants r WHERE r.slug=_slug AND r.takeaway_enabled AND public.is_public_restaurant(r.id) AND public.has_orders_plan(r.id));
$$;
REVOKE ALL ON FUNCTION public.public_takeaway_info(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_takeaway_info(text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.public_place_takeaway(_slug text, _items jsonb, _name text, _phone text, _tracking uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE re public.restaurants; it jsonb; d record; q int; out_items jsonb := '[]'::jsonb; tot numeric := 0; result uuid;
BEGIN
 IF _tracking IS NULL OR length(btrim(coalesce(_name,''))) NOT BETWEEN 2 AND 100 OR length(btrim(coalesce(_phone,''))) NOT BETWEEN 6 AND 30 OR _phone !~ '^[+0-9 ()-]+$' THEN RAISE EXCEPTION 'Dados de recolha inválidos'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND takeaway_enabled AND public.is_public_restaurant(id) AND public.has_orders_plan(id) FOR UPDATE;
 IF re.id IS NULL THEN RAISE EXCEPTION 'Take-away indisponível'; END IF;
 SELECT id INTO result FROM public.table_orders WHERE tracking_token=_tracking AND restaurant_id=re.id AND order_type='takeaway';
 IF result IS NOT NULL THEN RETURN result; END IF;
 IF _items IS NULL OR jsonb_typeof(_items)<>'array' THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
 IF jsonb_array_length(_items) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
 IF (SELECT count(*) FROM public.table_orders WHERE restaurant_id=re.id AND order_type='takeaway' AND customer_phone=btrim(_phone) AND created_at>now()-interval '5 minutes')>=3 THEN RAISE EXCEPTION 'Aguarde antes de enviar outro pedido'; END IF;
 FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
  q := (it->>'qty')::int;
  IF q IS NULL OR q NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
  SELECT d2.id, d2.name, coalesce(d2.promo_price,d2.price) AS p INTO d
  FROM public.dishes d2 JOIN public.categories c ON c.id=d2.category_id JOIN public.menus m ON m.id=c.menu_id
  WHERE d2.id=(it->>'dish_id')::uuid AND d2.restaurant_id=re.id AND c.restaurant_id=re.id AND m.restaurant_id=re.id AND m.published AND d2.available AND NOT d2.archived;
  IF NOT FOUND OR d.p<0 THEN RAISE EXCEPTION 'Produto indisponível'; END IF;
  out_items := out_items || jsonb_build_object('dish_id',d.id,'name',d.name,'price',d.p,'qty',q,'note',CASE WHEN coalesce((re.order_options->>'notes')::boolean,true) THEN left(btrim(coalesce(it->>'note','')),200) ELSE '' END);
  tot := tot+d.p*q;
 END LOOP;
 INSERT INTO public.table_orders(restaurant_id,table_id,table_label,order_type,customer_name,customer_phone,tracking_token,items,total)
 VALUES(re.id,NULL,'Take-away','takeaway',btrim(_name),btrim(_phone),_tracking,out_items,tot) RETURNING id INTO result;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.public_place_takeaway(text,jsonb,text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_place_takeaway(text,jsonb,text,text,uuid) TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.public_takeaway_status(_tracking uuid)
RETURNS TABLE(id uuid,status text,total numeric,created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT o.id,o.status,o.total,o.created_at FROM public.table_orders o WHERE o.tracking_token=_tracking AND o.order_type='takeaway';
$$;
REVOKE ALL ON FUNCTION public.public_takeaway_status(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_takeaway_status(uuid) TO anon,authenticated,service_role;