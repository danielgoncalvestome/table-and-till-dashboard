CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  from_support boolean NOT NULL DEFAULT false,
  body text NOT NULL,
  image_path text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT support_messages_content_check CHECK (
    char_length(body) <= 2000
    AND (char_length(btrim(body)) >= 1 OR image_path IS NOT NULL)
    AND (image_path IS NULL OR image_path LIKE restaurant_id::text || '/%')
  )
);
CREATE INDEX support_messages_restaurant_created_idx ON public.support_messages (restaurant_id, created_at);
CREATE INDEX support_messages_unread_idx ON public.support_messages (restaurant_id, from_support) WHERE read_at IS NULL;

GRANT SELECT, INSERT ON public.support_messages TO authenticated;
GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members and admins read support messages" ON public.support_messages
  FOR SELECT TO authenticated
  USING ((select public.is_member(restaurant_id)));

CREATE POLICY "Members write as venue, admins as support" ON public.support_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid())
    AND read_at IS NULL
    AND CASE WHEN from_support
      THEN (select public.has_role((select auth.uid()), 'admin'))
      ELSE (select public.is_member(restaurant_id))
    END
  );

CREATE OR REPLACE FUNCTION public.mark_support_read(_restaurant_id uuid, _as_support boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _as_support THEN
    IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  ELSIF NOT public.is_member(_restaurant_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  UPDATE public.support_messages
     SET read_at = now()
   WHERE restaurant_id = _restaurant_id
     AND from_support = NOT _as_support
     AND read_at IS NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.mark_support_read(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mark_support_read(uuid, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.broadcast_support_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  venue uuid;
  rang boolean := false;
BEGIN
  FOR venue IN SELECT DISTINCT restaurant_id FROM new_rows LOOP
    PERFORM realtime.send('{}'::jsonb, 'support_changed', 'support:' || venue::text, true);
    rang := true;
  END LOOP;
  IF rang THEN
    PERFORM realtime.send('{}'::jsonb, 'support_changed', 'support:admin', true);
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.broadcast_support_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  venue uuid;
  rang boolean := false;
BEGIN
  FOR venue IN SELECT restaurant_id FROM new_rows UNION SELECT restaurant_id FROM old_rows LOOP
    PERFORM realtime.send('{}'::jsonb, 'support_changed', 'support:' || venue::text, true);
    rang := true;
  END LOOP;
  IF rang THEN
    PERFORM realtime.send('{}'::jsonb, 'support_changed', 'support:admin', true);
  END IF;
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.broadcast_support_insert() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.broadcast_support_update() FROM public, anon, authenticated;

CREATE TRIGGER support_messages_broadcast_insert
  AFTER INSERT ON public.support_messages
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_support_insert();

CREATE TRIGGER support_messages_broadcast_update
  AFTER UPDATE ON public.support_messages
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_support_update();

CREATE POLICY support_broadcast_access ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    realtime.topic() LIKE 'support:%'
    AND CASE
      WHEN realtime.topic() = 'support:admin'
        THEN (select public.has_role((select auth.uid()), 'admin'))
      WHEN substr(realtime.topic(), 9) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_member(substr(realtime.topic(), 9)::uuid)
      ELSE false
    END
  );

CREATE POLICY "Support images are read by the venue and admins" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'support-images'
    AND CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_member(((storage.foldername(name))[1])::uuid)
      ELSE false END
  );

CREATE POLICY "Support images are uploaded by the venue and admins" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'support-images'
    AND CASE WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_member(((storage.foldername(name))[1])::uuid)
      ELSE false END
  );