export function resolveDisplayedPriceIdr(...candidates) {
  for (const value of candidates) {
    const amount = Number(value);
    if (Number.isInteger(amount) && amount >= 1000) return amount;
  }
  return 1000;
}

export function resolveDisplayedReprintAmountIdr({
  reprintPriceIdr,
  sessionPriceIdr,
  fallbackIdr,
} = {}) {
  return resolveDisplayedPriceIdr(reprintPriceIdr, sessionPriceIdr, fallbackIdr);
}
