import test from 'node:test';
import assert from 'node:assert/strict';
import { commitPendingFreeVoucher } from '../src/core/kioskFreeVoucher.js';

test('free voucher is not redeemed until the session commit runs', async () => {
  const calls = [];
  const result = await commitPendingFreeVoucher({
    pendingVoucher: { code: 'FREE1', isFree: true },
    deviceId: 'device-1',
    redeem: async (payload) => {
      calls.push(payload);
      return { code: 'FREE1', boothPassId: '11111111-1111-4111-8111-111111111111' };
    },
    grantBoothPass: async () => {},
    clearPendingVoucher: () => {},
  });

  assert.equal(result.ok, true);
  assert.deepEqual(calls, [{ deviceId: 'device-1', code: 'FREE1', dryRun: false }]);
});

test('discount vouchers are left pending and are not consumed at session start', async () => {
  let redeemed = false;
  const result = await commitPendingFreeVoucher({
    pendingVoucher: { code: 'HALF', isFree: false },
    deviceId: 'device-1',
    redeem: async () => {
      redeemed = true;
      return { code: 'HALF' };
    },
    grantBoothPass: () => {},
    clearPendingVoucher: () => {},
  });

  assert.equal(result.ok, true);
  assert.equal(result.skipped, true);
  assert.equal(redeemed, false);
});
