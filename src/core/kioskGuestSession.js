import { getFirstKioskGate } from './kioskGates.js';

const RESTORABLE_STEPS = new Set(['welcome', 'terms', 'payment', 'splash', 'active']);

export function resolveRestoredGuestSession(session, now = Date.now()) {
  if (!session || typeof session !== 'object') return null;
  const step = String(session.kioskStep || '');
  if (!RESTORABLE_STEPS.has(step)) return null;

  const endsAt = Number(session.kioskSessionEndsAt) || 0;
  if (step === 'active' && endsAt > 0 && endsAt <= now) {
    return null;
  }

  const pass = session.boothPass && typeof session.boothPass === 'object' ? session.boothPass : null;
  if (pass?.expiresAt) {
    const passExpires = new Date(pass.expiresAt).getTime();
    if (Number.isFinite(passExpires) && passExpires <= now) {
      return null;
    }
  }

  return {
    kioskStep: step,
    kioskSessionEndsAt: endsAt || null,
    kioskSessionDurationMs: Number(session.kioskSessionDurationMs) || 0,
    kioskGraceUsed: Boolean(session.kioskGraceUsed),
    boothPass: pass?.id
      ? {
          id: String(pass.id),
          templateId: pass.templateId || null,
          type: pass.type || 'paid',
          source: pass.source || '',
          orderId: pass.orderId || null,
          transactionId: pass.transactionId || null,
          grantedAt: Number(pass.grantedAt) || now,
          expiresAt: pass.expiresAt || null,
        }
      : null,
  };
}

export function shouldClearGuestEntitlementsOnStepChange({
  isKioskActive,
  previousStep,
  nextStep,
  kioskSettings,
}) {
  if (!isKioskActive) return false;
  const firstGate = getFirstKioskGate(kioskSettings);
  return nextStep === firstGate && previousStep !== firstGate;
}
