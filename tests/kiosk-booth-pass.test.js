import test from 'node:test';
import assert from 'node:assert/strict';
import { getFirstKioskGate, shouldEnforceKioskPaywall } from '../src/core/kioskGates.js';
import {
  resolveRestoredGuestSession,
  shouldClearGuestEntitlementsOnStepChange,
} from '../src/core/kioskGuestSession.js';

test('first kiosk gate falls through to terms or payment when welcome is off', () => {
  assert.equal(getFirstKioskGate({ welcomeEnabled: false, termsEnabled: true, paymentEnabled: true }), 'terms');
  assert.equal(getFirstKioskGate({ welcomeEnabled: false, termsEnabled: false, paymentEnabled: true }), 'payment');
});

test('returning to the first gate clears a leftover booth pass when welcome is off', () => {
  const settings = { welcomeEnabled: false, termsEnabled: true, paymentEnabled: true };

  assert.equal(
    shouldClearGuestEntitlementsOnStepChange({
      isKioskActive: true,
      previousStep: 'active',
      nextStep: 'terms',
      kioskSettings: settings,
    }),
    true
  );
});

test('advancing from terms to payment does not clear the current guest pass', () => {
  const settings = { welcomeEnabled: false, termsEnabled: true, paymentEnabled: true };

  assert.equal(
    shouldClearGuestEntitlementsOnStepChange({
      isKioskActive: true,
      previousStep: 'terms',
      nextStep: 'payment',
      kioskSettings: settings,
    }),
    false
  );
});

test('paywall stays off when kiosk payment is disabled', () => {
  assert.equal(
    shouldEnforceKioskPaywall({
      isElectronApp: true,
      kioskModeEnabled: true,
      isKioskActive: true,
      paymentEnabled: false,
    }),
    false
  );
  assert.equal(
    shouldEnforceKioskPaywall({
      isElectronApp: true,
      kioskModeEnabled: true,
      isKioskActive: true,
      paymentEnabled: true,
    }),
    true
  );
});

test('a persisted paid session can be restored before it expires', () => {
  const restored = resolveRestoredGuestSession({
    kioskStep: 'active',
    kioskSessionEndsAt: Date.now() + 60_000,
    kioskSessionDurationMs: 60_000,
    boothPass: {
      id: '11111111-1111-4111-8111-111111111111',
      type: 'paid',
      source: 'qris',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    },
  });
  assert.equal(restored.kioskStep, 'active');
  assert.equal(restored.boothPass.source, 'qris');
});

test('an expired persisted session is not restored', () => {
  assert.equal(
    resolveRestoredGuestSession({
      kioskStep: 'active',
      kioskSessionEndsAt: Date.now() - 1,
      boothPass: { id: 'pass-1', type: 'paid', source: 'qris' },
    }),
    null
  );
});

test('session reset target is the payment gate when welcome and terms are off', () => {
  assert.equal(
    getFirstKioskGate({ welcomeEnabled: false, termsEnabled: false, paymentEnabled: true }),
    'payment'
  );
  assert.equal(
    shouldClearGuestEntitlementsOnStepChange({
      isKioskActive: true,
      previousStep: 'active',
      nextStep: 'payment',
      kioskSettings: { welcomeEnabled: false, termsEnabled: false, paymentEnabled: true },
    }),
    true
  );
});
