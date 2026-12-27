-- Lock legacy Midtrans payment rows to service_role. RLS default-deny is not enough
-- while anon/authenticated still hold table grants from the public schema defaults.

ALTER TABLE public.kiosk_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiosk_payments FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.kiosk_payments FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.kiosk_payments TO service_role;
