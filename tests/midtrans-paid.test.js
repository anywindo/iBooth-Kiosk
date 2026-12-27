import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasWebhookPersistenceConfig,
  isMidtransPaidConfirmation,
  isPendingPaymentStatus,
} from '../supabase/functions/_shared/midtransPaid.ts';

test('settlement is paid only when status_code is 200', () => {
  assert.equal(isMidtransPaidConfirmation('200', 'settlement', 'accept'), true);
  assert.equal(isMidtransPaidConfirmation('201', 'settlement', 'accept'), false);
  assert.equal(isMidtransPaidConfirmation('200', 'pending', 'accept'), false);
});

test('capture requires fraud accept and status_code 200', () => {
  assert.equal(isMidtransPaidConfirmation('200', 'capture', 'accept'), true);
  assert.equal(isMidtransPaidConfirmation('200', 'capture', 'challenge'), false);
  assert.equal(isMidtransPaidConfirmation('201', 'capture', 'accept'), false);
});

test('legacy cancel may update only a pending payment row', () => {
  assert.equal(isPendingPaymentStatus('pending'), true);
  assert.equal(isPendingPaymentStatus('settlement'), false);
  assert.equal(isPendingPaymentStatus('capture'), false);
  assert.equal(isPendingPaymentStatus('cancel'), false);
});

test('webhook persistence requires both Supabase URL and service role key', () => {
  assert.equal(hasWebhookPersistenceConfig('https://example.supabase.co', 'service-role'), true);
  assert.equal(hasWebhookPersistenceConfig('', 'service-role'), false);
  assert.equal(hasWebhookPersistenceConfig('https://example.supabase.co', '  '), false);
  assert.equal(hasWebhookPersistenceConfig(undefined, undefined), false);
});
