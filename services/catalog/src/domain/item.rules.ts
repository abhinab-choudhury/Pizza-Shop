import { isValidPriceDeltaMinor, isValidPriceMinor } from './price.js';

export class InvalidItemError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidItemError';
  }
}

export function assertName(name: string): void {
  if (name.trim().length < 1 || name.length > 200) {
    throw new InvalidItemError('name must contain 1 to 200 characters');
  }
}

export function assertDescription(description: string | null | undefined): void {
  if (description !== undefined && description !== null && description.length > 2000) {
    throw new InvalidItemError('description must be at most 2000 characters');
  }
}

export function assertCurrency(currency: string): void {
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new InvalidItemError('currency must be a 3-letter uppercase code');
  }
}

export function assertPriceMinor(priceMinor: number): void {
  if (!isValidPriceMinor(priceMinor)) {
    throw new InvalidItemError('priceMinor must be a non-negative safe integer');
  }
}

export function assertSelectionBounds(min: number, max: number): void {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    min < 0 ||
    max < min
  ) {
    throw new InvalidItemError('selection bounds must satisfy 0 <= min <= max');
  }
}

export function assertUniqueNames(values: { name: string }[]): void {
  const names = values.map((value) => value.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) {
    throw new InvalidItemError('names must be unique within their group');
  }
}

export function assertPriceDeltaMinor(value: number): void {
  if (!isValidPriceDeltaMinor(value)) {
    throw new InvalidItemError('priceDeltaMinor must be a safe integer');
  }
}
