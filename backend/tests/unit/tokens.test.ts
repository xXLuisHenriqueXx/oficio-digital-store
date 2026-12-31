import { describe, expect, it } from 'vitest';
import { safeCompareTokens } from '../../src/domain/tokens';

describe('safe token comparison', () => {
  it('returns true for identical tokens', () => {
    expect(safeCompareTokens('abc123def456', 'abc123def456')).toBe(true);
  });

  it('returns false for different tokens of the same length', () => {
    expect(safeCompareTokens('abc123def456', 'abc123def457')).toBe(false);
  });

  it('returns false for tokens of different lengths or empty strings', () => {
    expect(safeCompareTokens('abc123', 'abc123456')).toBe(false);
    expect(safeCompareTokens('', '')).toBe(false);
    expect(safeCompareTokens('abc123', '')).toBe(false);
    expect(safeCompareTokens('', 'abc123')).toBe(false);
  });
});
