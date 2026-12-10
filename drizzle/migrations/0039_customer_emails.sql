ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS email_design jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.table_orders ADD COLUMN IF NOT EXISTS customer_email text;