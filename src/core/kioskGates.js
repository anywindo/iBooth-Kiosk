// Kiosk flow gate helpers
export function getFirstKioskGate(kioskSettings) {
  if (kioskSettings?.welcomeEnabled) return 'welcome';
  if (kioskSettings?.termsEnabled) return 'terms';
  if (kioskSettings?.paymentEnabled) return 'payment';
  return 'active';
}

export function shouldEnforceKioskPaywall({
  isElectronApp,
  kioskModeEnabled,
  isKioskActive,
  paymentEnabled,
} = {}) {
  return Boolean(
    isElectronApp &&
    kioskModeEnabled &&
    isKioskActive &&
    paymentEnabled !== false
  );
}

export function getNextKioskGate(currentStep, kioskSettings) {
  const hasTimer = (Number(kioskSettings?.sessionDurationMinutes) || 0) > 0;
  if (currentStep === 'welcome') {
    if (kioskSettings?.termsEnabled) return 'terms';
    if (kioskSettings?.paymentEnabled) return 'payment';
    return hasTimer ? 'splash' : 'active';
  }
  if (currentStep === 'terms') {
    if (kioskSettings?.paymentEnabled) return 'payment';
    return hasTimer ? 'splash' : 'active';
  }
  if (currentStep === 'payment') {
    return hasTimer ? 'splash' : 'active';
  }
  return 'active';
}
