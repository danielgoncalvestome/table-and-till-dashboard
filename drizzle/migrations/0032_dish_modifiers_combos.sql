ALTER TABLE public.dishes
  ADD COLUMN IF NOT EXISTS modifiers jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS combo jsonb;

CREATE TABLE public.modifier_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.modifier_templates TO authenticated;
GRANT ALL ON public.modifier_templates TO service_role;
ALTER TABLE public.modifier_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members manage modifier templates" ON public.modifier_templates FOR ALL TO authenticated
  USING (public.is_member(restaurant_id)) WITH CHECK (public.is_member(restaurant_id));