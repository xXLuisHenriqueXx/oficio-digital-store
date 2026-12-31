export function isPixExpired(paymentPayload: unknown, now: Date = new Date()): boolean {
  if (!paymentPayload || typeof paymentPayload !== 'object') {
    return false;
  }

  const expiresAt = (paymentPayload as { expiresAt?: unknown }).expiresAt;
  if (typeof expiresAt !== 'string' || !expiresAt.trim()) {
    return false;
  }

  const expirationTime = Date.parse(expiresAt);
  if (Number.isNaN(expirationTime)) {
    return false;
  }

  return expirationTime < now.getTime();
}
