-- Server-issued booth passes so a kiosk cannot unlock a paid session from renderer memory alone.

CREATE TABLE IF NOT EXISTS public.kiosk_booth_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  device_id uuid NOT NULL REFERENCES public.kiosk_devices(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('qris', 'voucher')),
  source_ref text NOT NULL,
  template_id text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, source_ref)
);

CREATE INDEX IF NOT EXISTS kiosk_booth_passes_device_status_idx
  ON public.kiosk_booth_passes (device_id, status, expires_at DESC);

CREATE TRIGGER kiosk_booth_passes_updated_at
  BEFORE UPDATE ON public.kiosk_booth_passes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.kiosk_booth_passes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kiosk_booth_passes FROM PUBLIC, anon, authenticated;

-- Legacy Midtrans rows claim a booth pass once the payment is confirmed.
ALTER TABLE public.kiosk_payments
  ADD COLUMN IF NOT EXISTS booth_claimed_at timestamptz,
  ADD COLUMN IF NOT EXISTS booth_pass_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS booth_pass_revoked_at timestamptz;
