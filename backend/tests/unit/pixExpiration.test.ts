import { describe, expect, it } from 'vitest';
import { isPixExpired } from '../../src/domain/pixExpiration';

describe('pix expiration check', () => {
  const now = new Date('2026-12-31T15:00:00.000Z');

  it('returns false when expiresAt is in the future', () => {
    expect(isPixExpired({ expiresAt: '2026-12-31T15:30:00.000Z' }, now)).toBe(false);
  });

  it('returns true when expiresAt is in the past', () => {
    expect(isPixExpired({ expiresAt: '2026-12-31T14:59:59.000Z' }, now)).toBe(true);
  });

  it('returns false when payload has no valid expiresAt', () => {
    expect(isPixExpired(null, now)).toBe(false);
    expect(isPixExpired(undefined, now)).toBe(false);
    expect(isPixExpired({}, now)).toBe(false);
    expect(isPixExpired({ expiresAt: 'not-a-date' }, now)).toBe(false);
    expect(isPixExpired({ expiresAt: 12345 }, now)).toBe(false);
  });
});
