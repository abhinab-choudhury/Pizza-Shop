export function isValidPriceMinor(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export function isValidPriceDeltaMinor(value: number): boolean {
  return Number.isSafeInteger(value);
}
