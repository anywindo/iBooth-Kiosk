import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasClaimedPreviewOutput,
  isPreviewBackToBoothLocked,
} from '../src/core/previewSessionLock.js';

test('back to booth stays unlocked in kiosk mode before any output is claimed', () => {
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      printState: 'idle',
      qrStatus: 'idle',
      sessionMedia: { shareInfo: null, hasPrinted: false, hasDownloaded: false, isUploadingQr: false },
    }),
    false
  );
});

test('back to booth locks in kiosk mode when printing or printed', () => {
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      printState: 'printing',
    }),
    true
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      printState: 'printed',
    }),
    true
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      printState: 'idle',
      sessionMedia: { hasPrinted: true },
    }),
    true
  );
});

test('back to booth locks in kiosk mode when QR upload is in flight or QR share URL exists', () => {
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      qrStatus: 'uploading',
    }),
    true
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      sessionMedia: { isUploadingQr: true },
    }),
    true
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      qrStatus: 'ready',
    }),
    true
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      qrStatus: 'idle',
      sessionMedia: { shareInfo: { shareUrl: 'https://ibooth.arwndoprtma.space/s/abc123' } },
    }),
    true
  );
});

test('failed QR upload before any shareUrl exists does not trap guest', () => {
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      qrStatus: 'error',
      sessionMedia: { shareInfo: null, isUploadingQr: false },
    }),
    false
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      qrStatus: 'error',
      sessionMedia: { shareInfo: { shareUrl: 'https://ibooth.arwndoprtma.space/s/abc123' } },
    }),
    true
  );
});

test('back to booth locks in kiosk mode after direct download', () => {
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: true,
      sessionMedia: { hasDownloaded: true },
    }),
    true
  );
});

test('back to booth never locks when kiosk mode is inactive', () => {
  assert.equal(
    hasClaimedPreviewOutput({
      printState: 'printed',
      qrStatus: 'ready',
      sessionMedia: {
        hasPrinted: true,
        hasDownloaded: true,
        shareInfo: { shareUrl: 'https://ibooth.arwndoprtma.space/s/abc123' },
      },
    }),
    true
  );
  assert.equal(
    isPreviewBackToBoothLocked({
      isKioskActive: false,
      printState: 'printed',
      qrStatus: 'ready',
      sessionMedia: {
        hasPrinted: true,
        hasDownloaded: true,
        shareInfo: { shareUrl: 'https://ibooth.arwndoprtma.space/s/abc123' },
      },
    }),
    false
  );
});
