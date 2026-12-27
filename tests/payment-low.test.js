import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isStoredPaidStatus,
  shouldKeepStoredPaidStatus,
} from '../supabase/functions/_shared/midtransPaid.ts';
import { resolveChargeTenantId } from '../supabase/functions/_shared/tenantScope.ts';
import {
  resolveDisplayedPriceIdr,
  resolveDisplayedReprintAmountIdr,
} from '../src/core/kioskPricing.js';

test('charge tenant comes from the registered device, not the first membership', () => {
  const resolved = resolveChargeTenantId({
    membershipTenantIds: ['tenant-a', 'tenant-b'],
    requestedTenantId: 'tenant-b',
    deviceTenantId: 'tenant-b',
  });
  assert.deepEqual(resolved, { ok: true, tenantId: 'tenant-b' });
});

test('charge rejects a device that belongs to a different tenant than requested', () => {
  const resolved = resolveChargeTenantId({
    membershipTenantIds: ['tenant-a', 'tenant-b'],
    requestedTenantId: 'tenant-a',
    deviceTenantId: 'tenant-b',
  });
  assert.equal(resolved.ok, false);
  assert.equal(resolved.status, 403);
});

test('paid capture rows are treated as paid and protected from late expire writes', () => {
  assert.equal(isStoredPaidStatus('capture', 'accept'), true);
  assert.equal(isStoredPaidStatus('settlement', null), true);
  assert.equal(isStoredPaidStatus('capture', 'challenge'), false);
  assert.equal(shouldKeepStoredPaidStatus('capture', 'accept', false), true);
  assert.equal(shouldKeepStoredPaidStatus('settlement', 'accept', false), true);
  assert.equal(shouldKeepStoredPaidStatus('pending', null, false), false);
});

test('reprint display never falls through to Rp 0 when a chargeable price exists', () => {
  assert.equal(resolveDisplayedReprintAmountIdr({ reprintPriceIdr: 0, sessionPriceIdr: 25000 }), 25000);
  assert.equal(resolveDisplayedReprintAmountIdr({ reprintPriceIdr: 500, sessionPriceIdr: 0, fallbackIdr: 0 }), 1000);
  assert.equal(resolveDisplayedPriceIdr(0, 15000), 15000);
});
