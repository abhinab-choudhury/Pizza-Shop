import {
  InvalidItemError,
  assertPriceDeltaMinor,
  assertSelectionBounds,
  assertUniqueNames,
} from './item.rules.js';

describe('composition rules', () => {
  it('accepts valid selection bounds', () => {
    expect(() => assertSelectionBounds(0, 2)).not.toThrow();
  });

  it('rejects reversed selection bounds', () => {
    expect(() => assertSelectionBounds(2, 1)).toThrow(InvalidItemError);
  });

  it('rejects duplicate names regardless of case', () => {
    expect(() =>
      assertUniqueNames([{ name: 'Regular' }, { name: ' regular ' }]),
    ).toThrow(InvalidItemError);
  });

  it('accepts negative price deltas but rejects unsafe integers', () => {
    expect(() => assertPriceDeltaMinor(-500)).not.toThrow();
    expect(() => assertPriceDeltaMinor(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      InvalidItemError,
    );
  });
});
