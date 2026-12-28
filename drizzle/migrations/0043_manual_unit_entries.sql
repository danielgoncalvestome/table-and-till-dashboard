CREATE TABLE public.manual_unit_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  dish_id uuid NOT NULL REFERENCES public.dishes(id) ON DELETE CASCADE,
  qty integer NOT NULL CHECK (qty BETWEEN 1 AND 10000),
  sold_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.manual_unit_entries IS 'Units a venue records by hand for statistics only; never an order and never revenue.';
CREATE INDEX manual_unit_entries_restaurant_sold_idx ON public.manual_unit_entries (restaurant_id, sold_at DESC, id DESC);
CREATE INDEX manual_unit_entries_dish_idx ON public.manual_unit_entries (dish_id);
GRANT SELECT, INSERT, DELETE ON public.manual_unit_entries TO authenticated;
GRANT ALL ON public.manual_unit_entries TO service_role;
ALTER TABLE public.manual_unit_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read manual units" ON public.manual_unit_entries FOR SELECT TO authenticated
  USING (public.is_member(restaurant_id));
CREATE POLICY "editors add manual units" ON public.manual_unit_entries FOR INSERT TO authenticated
  WITH CHECK ((public.has_perm(restaurant_id, 'menus') OR public.has_perm(restaurant_id, 'analytics'))
    AND EXISTS (SELECT 1 FROM public.dishes d WHERE d.id = dish_id AND d.restaurant_id = manual_unit_entries.restaurant_id));
CREATE POLICY "editors remove manual units" ON public.manual_unit_entries FOR DELETE TO authenticated
  USING (public.has_perm(restaurant_id, 'menus') OR public.has_perm(restaurant_id, 'analytics'));