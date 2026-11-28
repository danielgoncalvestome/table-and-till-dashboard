CREATE OR REPLACE FUNCTION public.admin_update_venue_record(_restaurant_id uuid, _notes text DEFAULT NULL, _needs_review boolean DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 INSERT INTO public.admin_venue_records(restaurant_id,notes,needs_review) VALUES(_restaurant_id,coalesce(_notes,''),coalesce(_needs_review,false))
 ON CONFLICT(restaurant_id) DO UPDATE SET notes=coalesce(_notes,admin_venue_records.notes), needs_review=coalesce(_needs_review,admin_venue_records.needs_review), updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.admin_update_venue_record(uuid,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_venue_record(uuid,text,boolean) TO authenticated;