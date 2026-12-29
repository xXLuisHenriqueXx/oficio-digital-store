import { describe, expect, it } from 'vitest';
import { signWebhookPayload, verifyWebhookSignature } from '../../src/domain/hmac';

describe('webhook hmac signature', () => {
  const secret = 'test-webhook-secret';
  const payload = JSON.stringify({
    eventId: 'evt_123',
    eventType: 'payment.succeeded',
    externalId: 'sim_pix_abc',
  });

  it('signs and verifies a valid payload', () => {
    const signature = signWebhookPayload(payload, secret);

    expect(signature).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyWebhookSignature(payload, signature, secret)).toBe(true);
  });

  it('rejects a tampered payload', () => {
    const signature = signWebhookPayload(payload, secret);
    const tampered = payload.replace('sim_pix_abc', 'sim_pix_xyz');

    expect(verifyWebhookSignature(tampered, signature, secret)).toBe(false);
  });

  it('rejects an incorrect secret', () => {
    const signature = signWebhookPayload(payload, secret);

    expect(verifyWebhookSignature(payload, signature, 'wrong-secret')).toBe(false);
  });

  it('rejects empty, malformed, or wrong-length signatures safely', () => {
    expect(verifyWebhookSignature(payload, '', secret)).toBe(false);
    expect(verifyWebhookSignature(payload, 'not-a-valid-hex', secret)).toBe(false);
    expect(verifyWebhookSignature(payload, 'abcd', secret)).toBe(false);
  });
});
