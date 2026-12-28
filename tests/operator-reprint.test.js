import test from 'node:test';
import assert from 'node:assert/strict';
import { canOfferOperatorReprint } from '../src/core/operatorReprint.js';

test('operator reprint is available only after a kiosk print', () => {
  assert.equal(
    canOfferOperatorReprint({ isKioskActive: true, printState: 'printed', disablePrinting: false }),
    true
  );
  assert.equal(
    canOfferOperatorReprint({ isKioskActive: true, printState: 'idle', disablePrinting: false }),
    false
  );
  assert.equal(
    canOfferOperatorReprint({ isKioskActive: false, printState: 'printed', disablePrinting: false }),
    false
  );
  assert.equal(
    canOfferOperatorReprint({ isKioskActive: true, printState: 'printed', disablePrinting: true }),
    false
  );
});
