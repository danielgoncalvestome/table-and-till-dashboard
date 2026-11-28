CREATE OR REPLACE FUNCTION public.admin_update_venue_location(_restaurant_id uuid, _address text, _postal_code text, _city text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.restaurants SET address = NULLIF(btrim(_address),''), postal_code = NULLIF(btrim(_postal_code),''), city = NULLIF(btrim(_city),'') WHERE id = _restaurant_id;
END $$;
REVOKE ALL ON FUNCTION public.admin_update_venue_location(uuid,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_venue_location(uuid,text,text,text) TO authenticated;