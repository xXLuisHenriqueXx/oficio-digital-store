import { describe, expect, it } from 'vitest';
import { calculateAverageTicketCents, calculateConversionRate } from '../../src/domain/metrics';

describe('admin metrics calculations', () => {
  it('computes average ticket cents and returns 0 when there are no paid orders', () => {
    expect(calculateAverageTicketCents(0, 0)).toBe(0);
    expect(calculateAverageTicketCents(4900, 1)).toBe(4900);
    expect(calculateAverageTicketCents(10000, 3)).toBe(3333);
    expect(calculateAverageTicketCents(10001, 3)).toBe(3334);
  });

  it('computes conversion rate percentage rounded to 2 decimal places', () => {
    expect(calculateConversionRate(0, 0)).toBe(0);
    expect(calculateConversionRate(1, 3)).toBe(33.33);
    expect(calculateConversionRate(2, 3)).toBe(66.67);
    expect(calculateConversionRate(4, 4)).toBe(100);
  });
});
