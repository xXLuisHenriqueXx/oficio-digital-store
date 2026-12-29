import crypto from 'node:crypto';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function generateOrderCode(): string {
  let suffix = '';

  for (let i = 0; i < 6; i += 1) {
    suffix += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }

  return `OF-${suffix}`;
}
