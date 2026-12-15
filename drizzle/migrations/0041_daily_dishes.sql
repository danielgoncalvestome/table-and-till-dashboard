ALTER TABLE public.dishes ALTER COLUMN category_id DROP NOT NULL;
COMMENT ON COLUMN public.dishes.category_id IS 'NULL = daily dish (prato do dia): shown on the menu only on the days listed in daily_dish_days';

CREATE TABLE public.daily_dish_days (
  dish_id uuid NOT NULL REFERENCES public.dishes(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  day date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dish_id, day)
);
CREATE INDEX daily_dish_days_restaurant_day_idx ON public.daily_dish_days (restaurant_id, day DESC);

GRANT SELECT ON public.daily_dish_days TO anon;
GRANT SELECT, INSERT, DELETE ON public.daily_dish_days TO authenticated;
GRANT ALL ON public.daily_dish_days TO service_role;

ALTER TABLE public.daily_dish_days ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public reads daily days" ON public.daily_dish_days FOR SELECT TO anon
  USING (public.is_public_restaurant(restaurant_id));
CREATE POLICY "members read daily days" ON public.daily_dish_days FOR SELECT TO authenticated
  USING (public.is_public_restaurant(restaurant_id) OR public.is_member(restaurant_id));
CREATE POLICY "menu editors add daily days" ON public.daily_dish_days FOR INSERT TO authenticated
  WITH CHECK (public.has_perm(restaurant_id, 'menus') AND EXISTS (SELECT 1 FROM public.dishes d WHERE d.id = dish_id AND d.restaurant_id = daily_dish_days.restaurant_id));
CREATE POLICY "menu editors remove daily days" ON public.daily_dish_days FOR DELETE TO authenticated
  USING (public.has_perm(restaurant_id, 'menus'));

CREATE OR REPLACE FUNCTION public.public_place_takeaway(_slug text, _items jsonb, _name text, _phone text, _tracking uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE re public.restaurants; it jsonb; d record; q int; out_items jsonb := '[]'::jsonb; tot numeric := 0; result uuid; today date;
BEGIN
 IF _tracking IS NULL OR length(btrim(coalesce(_name,''))) NOT BETWEEN 2 AND 100 OR length(btrim(coalesce(_phone,''))) NOT BETWEEN 6 AND 30 OR _phone !~ '^[+0-9 ()-]+$' THEN RAISE EXCEPTION 'Dados de recolha inválidos'; END IF;
 SELECT * INTO re FROM public.restaurants WHERE slug=_slug AND takeaway_enabled AND public.is_public_restaurant(id) AND public.has_orders_plan(id) FOR UPDATE;
 IF re.id IS NULL THEN RAISE EXCEPTION 'Take-away indisponível'; END IF;
 SELECT id INTO result FROM public.table_orders WHERE tracking_token=_tracking AND restaurant_id=re.id AND order_type='takeaway';
 IF result IS NOT NULL THEN RETURN result; END IF;
 IF _items IS NULL OR jsonb_typeof(_items)<>'array' THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
 IF jsonb_array_length(_items) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Pedido inválido'; END IF;
 IF (SELECT count(*) FROM public.table_orders WHERE restaurant_id=re.id AND order_type='takeaway' AND customer_phone=btrim(_phone) AND created_at>now()-interval '5 minutes')>=3 THEN RAISE EXCEPTION 'Aguarde antes de enviar outro pedido'; END IF;
 today := (now() AT TIME ZONE coalesce(nullif(re.booking_rules->>'timezone',''), re.timezone))::date;
 FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
  q := (it->>'qty')::int;
  IF q IS NULL OR q NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
  SELECT d2.id, d2.name, coalesce(d2.promo_price,d2.price) AS p INTO d
  FROM public.dishes d2 LEFT JOIN public.categories c ON c.id=d2.category_id LEFT JOIN public.menus m ON m.id=c.menu_id
  WHERE d2.id=(it->>'dish_id')::uuid AND d2.restaurant_id=re.id AND d2.available AND NOT d2.archived
    AND ((c.restaurant_id=re.id AND m.restaurant_id=re.id AND m.published)
      OR (d2.category_id IS NULL AND EXISTS (SELECT 1 FROM public.daily_dish_days dd WHERE dd.dish_id=d2.id AND dd.day=today)));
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