import { supabase } from '../utils/supabase.js';

async function invokeMidtrans(payload) {
  const { data, error } = await supabase.functions.invoke('midtrans-qris', {
    body: payload,
  });

  if (error) {
    let message = error.message || 'Midtrans request failed';
    try {
      if (error.context && typeof error.context.json === 'function') {
        const ctxBody = await error.context.json();
        if (ctxBody?.error) message = ctxBody.error;
      }
    } catch {
      // Ignore context parse failure and keep default message
    }
    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function createQrisCharge({
  acquirer = 'gopay',
  transactionType = 'session',
  tenantId,
  deviceId,
} = {}) {
  return invokeMidtrans({
    action: 'charge',
    acquirer,
    transactionType: transactionType === 'reprint' ? 'reprint' : 'session',
    ...(tenantId ? { tenantId } : {}),
    ...(deviceId ? { deviceId } : {}),
  });
}

export async function getQrisStatus(orderId) {
  return invokeMidtrans({
    action: 'status',
    orderId,
  });
}

export async function cancelQrisTransaction(orderId) {
  return invokeMidtrans({
    action: 'cancel',
    orderId,
  });
}

export async function claimLegacyBoothPass(orderId) {
  return invokeMidtrans({
    action: 'claim_booth_pass',
    orderId,
  });
}

export async function verifyLegacyBoothPass(orderId) {
  return invokeMidtrans({
    action: 'verify_booth_pass',
    orderId,
  });
}

export async function revokeLegacyBoothPass(orderId) {
  return invokeMidtrans({
    action: 'revoke_booth_pass',
    orderId,
  });
}
