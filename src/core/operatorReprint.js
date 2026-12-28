export const OPERATOR_REPRINT_HOLD_MS = 1200;

export function canOfferOperatorReprint({
  isKioskActive,
  printState,
  disablePrinting,
} = {}) {
  return Boolean(isKioskActive && printState === 'printed' && !disablePrinting);
}
