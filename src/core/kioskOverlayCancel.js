export function resolveOverlayCancelTarget({
  useDashApi,
  deviceId,
  transactionId,
  orderId,
} = {}) {
  if (useDashApi) {
    if (deviceId && (transactionId || orderId)) {
      return {
        api: 'dash',
        deviceId,
        transactionId: transactionId || null,
        orderId: orderId || null,
      };
    }
    return null;
  }

  if (orderId) {
    return { api: 'legacy', orderId };
  }

  return null;
}
