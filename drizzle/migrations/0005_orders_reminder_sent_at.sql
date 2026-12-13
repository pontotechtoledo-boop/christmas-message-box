ALTER TABLE public.orders ADD COLUMN reminder_sent_at timestamptz;
CREATE INDEX orders_pending_reminder_idx ON public.orders (created_at) WHERE status = 'pending' AND reminder_sent_at IS NULL;
CREATE INDEX orders_email_idx ON public.orders (email);