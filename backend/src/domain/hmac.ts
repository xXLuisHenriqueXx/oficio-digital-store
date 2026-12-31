import crypto from 'node:crypto';
import { safeCompareTokens } from './tokens';

export function signWebhookPayload(rawBody: string | Buffer, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

export function verifyWebhookSignature(
  rawBody: string | Buffer,
  signature: string,
  secret: string,
): boolean {
  const expected = signWebhookPayload(rawBody, secret);
  return safeCompareTokens(expected, signature);
}
