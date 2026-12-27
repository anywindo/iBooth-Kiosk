-- Bind legacy Midtrans QRIS rows to the tenant and user that created them.
ALTER TABLE public.kiosk_payments
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS kiosk_payments_tenant_id_idx
  ON public.kiosk_payments (tenant_id);

CREATE INDEX IF NOT EXISTS kiosk_payments_created_by_idx
  ON public.kiosk_payments (created_by);

REVOKE ALL ON public.kiosk_payments FROM PUBLIC, anon, authenticated;
