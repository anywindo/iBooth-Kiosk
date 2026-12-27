import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveOverlayCancelTarget } from '../src/core/kioskOverlayCancel.js';

test('Dash overlay cancel uses the Dash API for a Dash order id', () => {
  assert.deepEqual(
    resolveOverlayCancelTarget({
      useDashApi: true,
      deviceId: 'device-1',
      transactionId: 'tx-1',
      orderId: 'IB-DASH-1',
    }),
    {
      api: 'dash',
      deviceId: 'device-1',
      transactionId: 'tx-1',
      orderId: 'IB-DASH-1',
    }
  );
});

test('Dash overlay cancel stays on Dash when only the order id is known', () => {
  assert.deepEqual(
    resolveOverlayCancelTarget({
      useDashApi: true,
      deviceId: 'device-1',
      orderId: 'IB-DASH-1',
    }),
    {
      api: 'dash',
      deviceId: 'device-1',
      transactionId: null,
      orderId: 'IB-DASH-1',
    }
  );
});

test('Dash overlay never falls back to the legacy cancel API', () => {
  assert.equal(
    resolveOverlayCancelTarget({
      useDashApi: true,
      orderId: 'IB-DASH-1',
    }),
    null
  );
});

test('legacy overlay cancel still uses the Midtrans edge function', () => {
  assert.deepEqual(
    resolveOverlayCancelTarget({
      useDashApi: false,
      orderId: 'IB-LEGACY-1',
    }),
    { api: 'legacy', orderId: 'IB-LEGACY-1' }
  );
});
