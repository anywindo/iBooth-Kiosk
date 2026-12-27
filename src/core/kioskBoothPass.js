import {
  issueKioskBoothPass,
  revokeKioskBoothPass,
  verifyKioskBoothPass,
} from './kioskApi.js';
import {
  claimLegacyBoothPass,
  revokeLegacyBoothPass,
  verifyLegacyBoothPass,
} from './midtransService.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isServerBoothPassId(value) {
  return UUID_REGEX.test(String(value || '').trim());
}

export async function authorizeBoothPass({
  id,
  templateId = null,
  type = 'paid',
  source,
  orderId = null,
  transactionId = null,
  deviceId,
  dashRegistered,
} = {}) {
  const grantedAt = Date.now();
  const base = {
    templateId: templateId || null,
    type: type || 'paid',
    grantedAt,
  };

  if (type === 'free' && source === 'free_credit') {
    return {
      ...base,
      id: String(id || `free-${grantedAt}`),
      source: 'free_credit',
      orderId: null,
      transactionId: null,
      expiresAt: null,
    };
  }

  if (source === 'voucher' || (type === 'free' && isServerBoothPassId(id))) {
    if (!isServerBoothPassId(id)) {
      throw new Error('Booth pass voucher tidak valid');
    }
    if (dashRegistered && deviceId) {
      const verified = await verifyKioskBoothPass({ deviceId, passId: id, templateId });
      if (!verified?.valid) {
        throw new Error('Booth pass voucher tidak berlaku');
      }
      return {
        ...base,
        id,
        source: 'voucher',
        orderId: null,
        transactionId: null,
        expiresAt: verified.expiresAt || null,
      };
    }
    throw new Error('Booth pass voucher membutuhkan perangkat terdaftar');
  }

  if (dashRegistered && deviceId && isServerBoothPassId(transactionId || id)) {
    const txId = String(transactionId || id);
    const issued = await issueKioskBoothPass({
      deviceId,
      transactionId: txId,
      templateId,
    });
    if (!issued?.passId) {
      throw new Error('Gagal menerbitkan booth pass');
    }
    return {
      ...base,
      id: issued.passId,
      source: 'qris',
      orderId: orderId || null,
      transactionId: txId,
      expiresAt: issued.expiresAt || null,
    };
  }

  const legacyOrderId = String(orderId || id || '').trim();
  if (!legacyOrderId) {
    throw new Error('Order pembayaran tidak valid');
  }
  const claimed = await claimLegacyBoothPass(legacyOrderId);
  return {
    ...base,
    id: legacyOrderId,
    source: 'legacy',
    orderId: legacyOrderId,
    transactionId: transactionId || null,
    expiresAt: claimed?.expiresAt || null,
  };
}

export async function revalidateBoothPass({
  pass,
  templateId = null,
  deviceId,
  dashRegistered,
} = {}) {
  if (!pass?.id) return false;
  if (pass.source === 'free_credit' || pass.type === 'free' && pass.source === 'free_credit') {
    return true;
  }
  if (pass.expiresAt) {
    const expiresAt = new Date(pass.expiresAt).getTime();
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) return false;
  }
  if (templateId && pass.templateId && pass.templateId !== templateId) {
    return false;
  }

  if (pass.source === 'legacy' || (!dashRegistered && pass.orderId)) {
    const orderId = pass.orderId || pass.id;
    const verified = await verifyLegacyBoothPass(orderId);
    return Boolean(verified?.valid);
  }

  if (!deviceId || !isServerBoothPassId(pass.id)) return false;
  const verified = await verifyKioskBoothPass({
    deviceId,
    passId: pass.id,
    templateId,
  });
  return Boolean(verified?.valid);
}

export async function revokeAuthorizedBoothPass({
  pass,
  deviceId,
  dashRegistered,
} = {}) {
  if (!pass?.id) return;
  try {
    if (pass.source === 'legacy' || (!dashRegistered && pass.orderId)) {
      await revokeLegacyBoothPass(pass.orderId || pass.id);
      return;
    }
    if (deviceId && isServerBoothPassId(pass.id) && pass.source !== 'free_credit') {
      await revokeKioskBoothPass({ deviceId, passId: pass.id });
    }
  } catch {
    // Session reset must still clear the local pass if revoke is unreachable.
  }
}
