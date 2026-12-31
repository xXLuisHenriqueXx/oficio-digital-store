import { describe, expect, it } from 'vitest';
import { calculateCommissionCents } from '../../src/domain/commission';

describe('commission calculation', () => {
  it('calculates integer commission cents from basis points with rounding', () => {
    expect(calculateCommissionCents(4900, 1000)).toBe(490);
    expect(calculateCommissionCents(14900, 1500)).toBe(2235);
    expect(calculateCommissionCents(333, 1000)).toBe(33);
    expect(calculateCommissionCents(335, 1000)).toBe(34);
    expect(calculateCommissionCents(1999, 1500)).toBe(300);
  });

  it('handles 0 bps, 10000 bps (100%), and zero amount', () => {
    expect(calculateCommissionCents(4900, 0)).toBe(0);
    expect(calculateCommissionCents(4900, 10000)).toBe(4900);
    expect(calculateCommissionCents(0, 1500)).toBe(0);
  });

  it('rejects negative, non-integer, or out-of-range inputs', () => {
    expect(() => calculateCommissionCents(-100, 1000)).toThrow();
    expect(() => calculateCommissionCents(1000, -1)).toThrow();
    expect(() => calculateCommissionCents(1000, 10001)).toThrow();
    expect(() => calculateCommissionCents(100.5, 1000)).toThrow();
    expect(() => calculateCommissionCents(1000, 12.5)).toThrow();
  });
});
