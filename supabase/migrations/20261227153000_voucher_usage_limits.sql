-- Count a voucher use only while the voucher is active and still under max_uses.
-- Concurrent paid charges serialize on the voucher row and cannot push used_count past the limit.

CREATE OR REPLACE FUNCTION public.apply_voucher_usage_on_paid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.voucher_id IS NOT NULL
     AND NEW.status = 'paid'
     AND OLD.status IS DISTINCT FROM 'paid' THEN
    UPDATE public.vouchers
    SET used_count = used_count + 1
    WHERE id = NEW.voucher_id
      AND is_active = true
      AND used_count < max_uses;
  END IF;
  RETURN NEW;
END;
$$;

UPDATE public.vouchers
SET used_count = max_uses
WHERE used_count > max_uses;

ALTER TABLE public.vouchers
  DROP CONSTRAINT IF EXISTS vouchers_used_count_lte_max_uses;

ALTER TABLE public.vouchers
  ADD CONSTRAINT vouchers_used_count_lte_max_uses
  CHECK (used_count <= max_uses);

-- Reserve the pending QRIS row while the voucher is locked so two charges
-- cannot both pass the quota check for the last remaining use.
CREATE OR REPLACE FUNCTION public.create_pending_voucher_transaction(
  p_tenant_id uuid,
  p_device_id uuid,
  p_order_id text,
  p_amount_idr integer,
  p_expires_at timestamptz,
  p_voucher_id uuid,
  p_transaction_type text
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_voucher public.vouchers%ROWTYPE;
  v_pending integer;
  v_tx public.transactions%ROWTYPE;
BEGIN
  SELECT *
  INTO v_voucher
  FROM public.vouchers
  WHERE id = p_voucher_id
    AND tenant_id = p_tenant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'VOUCHER_NOT_FOUND';
  END IF;

  IF NOT v_voucher.is_active THEN
    RAISE EXCEPTION 'VOUCHER_INACTIVE';
  END IF;

  IF v_voucher.expires_at IS NOT NULL AND v_voucher.expires_at <= now() THEN
    RAISE EXCEPTION 'VOUCHER_EXPIRED';
  END IF;

  IF v_voucher.device_id IS NOT NULL AND v_voucher.device_id <> p_device_id THEN
    RAISE EXCEPTION 'VOUCHER_DEVICE_MISMATCH';
  END IF;

  SELECT count(*)
  INTO v_pending
  FROM public.transactions
  WHERE voucher_id = p_voucher_id
    AND status = 'pending'
    AND expires_at > now();

  IF v_voucher.used_count + v_pending >= v_voucher.max_uses THEN
    RAISE EXCEPTION 'VOUCHER_RESERVED';
  END IF;

  INSERT INTO public.transactions (
    tenant_id,
    device_id,
    order_id,
    provider,
    transaction_type,
    amount_idr,
    status,
    expires_at,
    voucher_id
  )
  VALUES (
    p_tenant_id,
    p_device_id,
    p_order_id,
    'midtrans',
    p_transaction_type,
    p_amount_idr,
    'pending',
    p_expires_at,
    p_voucher_id
  )
  RETURNING * INTO v_tx;

  RETURN v_tx;
END;
$$;

REVOKE ALL ON FUNCTION public.create_pending_voucher_transaction(uuid, uuid, text, integer, timestamptz, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_pending_voucher_transaction(uuid, uuid, text, integer, timestamptz, uuid, text) TO service_role;
