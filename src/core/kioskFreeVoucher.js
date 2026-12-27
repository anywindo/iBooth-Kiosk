export async function commitPendingFreeVoucher({
  pendingVoucher,
  deviceId,
  redeem,
  grantBoothPass,
  clearPendingVoucher,
} = {}) {
  if (!pendingVoucher?.isFree) {
    return { ok: true, skipped: true };
  }

  const code = String(pendingVoucher.code || '').trim().toUpperCase();
  if (!deviceId || !code || typeof redeem !== 'function') {
    return { ok: false, error: 'Voucher tidak dapat digunakan' };
  }

  const redeemed = await redeem({ deviceId, code, dryRun: false });
  const redeemedCode = String(redeemed?.code || code).trim().toUpperCase();
  const boothPassId = String(redeemed?.boothPassId || '').trim();
  if (!boothPassId) {
    return { ok: false, error: 'Voucher tidak dapat digunakan' };
  }
  await grantBoothPass?.({
    id: boothPassId,
    templateId: null,
    type: 'free',
    source: 'voucher',
  });
  clearPendingVoucher?.();
  return { ok: true, code: redeemedCode, boothPassId };
}
