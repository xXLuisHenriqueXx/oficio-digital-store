import crypto from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/config/prisma';
import { signWebhookPayload } from '../../src/domain/hmac';

const runId = crypto.randomUUID().slice(0, 8);
const testEmail = `comprador-${runId}@teste.oficiodigital.local`;
const createdOrderIds: string[] = [];
const createdEventIds: string[] = [];

const VALID_CPF = '529.982.247-25';
const PRODUCT_SLUG = 'guia-pratico-precificacao-freelancers';

afterAll(async () => {
  if (createdEventIds.length > 0) {
    await prisma.webhookEvent.deleteMany({
      where: { eventId: { in: createdEventIds } },
    });
  }

  const testOrders = await prisma.order.findMany({
    where: {
      OR: [
        ...(createdOrderIds.length > 0 ? [{ id: { in: createdOrderIds } }] : []),
        { customerEmail: { endsWith: '@teste.oficiodigital.local' } },
      ],
    },
    select: { id: true },
  });

  const orderIdsToDelete = testOrders.map((o) => o.id);

  if (orderIdsToDelete.length > 0) {
    await prisma.affiliateCommission.deleteMany({
      where: { orderId: { in: orderIdsToDelete } },
    });

    await prisma.orderEvent.deleteMany({
      where: { orderId: { in: orderIdsToDelete } },
    });

    await prisma.payment.deleteMany({
      where: { orderId: { in: orderIdsToDelete } },
    });

    await prisma.order.deleteMany({
      where: { id: { in: orderIdsToDelete } },
    });
  }

  await prisma.$disconnect();
});

async function createTestOrder(overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/orders')
    .send({
      productSlug: PRODUCT_SLUG,
      customerName: 'Lucas Andrade',
      customerEmail: testEmail,
      customerDocument: VALID_CPF,
      customerPhone: '11987654321',
      ...overrides,
    });

  if (res.status === 201 && res.body?.id) {
    createdOrderIds.push(res.body.id as string);
  }

  return res;
}

describe('checkout and catalog integration', () => {
  it('lists active products and fetches product details by slug', async () => {
    const listRes = await request(app).get('/api/products');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.length).toBeGreaterThanOrEqual(4);

    const detailRes = await request(app).get(`/api/products/${PRODUCT_SLUG}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.slug).toBe(PRODUCT_SLUG);
    expect(detailRes.body.priceCents).toBe(4900);

    const missingRes = await request(app).get('/api/products/produto-inexistente');
    expect(missingRes.status).toBe(404);
  });

  it('rejects order creation with an invalid CPF', async () => {
    const res = await createTestOrder({ customerDocument: '111.111.111-11' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('creates an order using price from database, masks CPF in listing, and hides delivery until paid', async () => {
    const createRes = await createTestOrder({ affiliateCode: 'parceiro10' });

    expect(createRes.status).toBe(201);
    expect(createRes.headers['x-request-id']).toBeTruthy();
    expect(createRes.body.code).toMatch(/^OF-[2-9A-HJ-NP-Z]{6}$/);
    expect(createRes.body.amountCents).toBe(4900);
    expect(createRes.body.status).toBe('PENDING');
    expect(createRes.body.affiliateCode).toBe('PARCEIRO10');
    expect(createRes.body.product.slug).toBe(PRODUCT_SLUG);

    const orderCode = createRes.body.code as string;

    const listRes = await request(app)
      .get('/api/orders')
      .query({ email: testEmail, page: 1, limit: 10 });

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);
    const listed = listRes.body.data.find((o: { code: string }) => o.code === orderCode);
    expect(listed).toBeDefined();
    expect(listed.customerDocument).toBe('***.982.247-**');

    const detailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.code).toBe(orderCode);
    expect(detailRes.body.delivery).toBeNull();
    expect(detailRes.body.affiliate).toEqual({
      code: 'PARCEIRO10',
      name: 'Beatriz Alencar',
    });
    expect(detailRes.body.affiliate).not.toHaveProperty('email');
    expect(detailRes.body.events.map((e: { type: string }) => e.type)).toEqual(['ORDER_CREATED']);
  });

  it('rejects unknown or inactive affiliate codes with 400 INVALID_AFFILIATE_CODE', async () => {
    const res = await createTestOrder({ affiliateCode: 'INEXISTENTE99' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_AFFILIATE_CODE');
  });

  it('handles Pix payment with Idempotency-Key replay, conflict detection, signed webhook, and terminal protection', async () => {
    const orderRes = await createTestOrder();
    expect(orderRes.status).toBe(201);
    const orderCode = orderRes.body.code as string;

    const otherOrderRes = await createTestOrder();
    expect(otherOrderRes.status).toBe(201);
    const otherOrderCode = otherOrderRes.body.code as string;

    const missingKeyRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .send({ method: 'PIX' });
    expect(missingKeyRes.status).toBe(400);

    const idempotencyKey = `idem-pix-${runId}-${crypto.randomUUID()}`;

    const payRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ method: 'PIX' });

    expect(payRes.status).toBe(201);
    expect(payRes.body.payment.gateway).toBe('simulated-gateway');
    expect(payRes.body.payment.method).toBe('PIX');
    expect(payRes.body.payment.status).toBe('PENDING');
    expect(payRes.body.payment.externalId).toMatch(/^sim_pix_/);
    expect(payRes.body.payment.paymentPayload.pixCopyPaste).toContain('SANDBOX');
    expect(payRes.body.order.status).toBe('AWAITING_PAYMENT');

    const replayRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ method: 'PIX' });

    expect(replayRes.status).toBe(200);
    expect(replayRes.body.payment.id).toBe(payRes.body.payment.id);
    expect(replayRes.body.payment.externalId).toBe(payRes.body.payment.externalId);

    const paymentsInDb = await prisma.payment.count({
      where: { orderId: orderRes.body.id as string },
    });
    expect(paymentsInDb).toBe(1);

    const conflictRes = await request(app)
      .post(`/api/orders/${otherOrderCode}/pay`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ method: 'PIX' });

    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');

    const externalId = payRes.body.payment.externalId as string;
    const eventId = `evt-paid-${runId}-${crypto.randomUUID()}`;
    createdEventIds.push(eventId);

    const webhookBody = JSON.stringify({
      eventId,
      eventType: 'payment.succeeded',
      externalId,
    });

    const invalidSigRes = await request(app)
      .post('/api/webhooks/payments')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', 'assinatura-invalida')
      .send(webhookBody);

    expect(invalidSigRes.status).toBe(401);

    const validSignature = signWebhookPayload(webhookBody, env.WEBHOOK_SECRET);
    const webhookRes = await request(app)
      .post('/api/webhooks/payments')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', validSignature)
      .send(webhookBody);

    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body).toEqual({ received: true, duplicated: false });

    const paidDetailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(paidDetailRes.status).toBe(200);
    expect(paidDetailRes.body.status).toBe('PAID');
    expect(paidDetailRes.body.delivery).not.toBeNull();
    expect(paidDetailRes.body.delivery.deliveryToken).toMatch(/^[a-f0-9]{48}$/);
    expect(paidDetailRes.body.payments[0].status).toBe('SUCCEEDED');
    expect(paidDetailRes.body.payments[0].paidAt).toBeTruthy();

    const duplicateWebhookRes = await request(app)
      .post('/api/webhooks/payments')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', validSignature)
      .send(webhookBody);

    expect(duplicateWebhookRes.status).toBe(200);
    expect(duplicateWebhookRes.body).toEqual({ received: true, duplicated: true });

    const lateEventId = `evt-late-cancel-${runId}-${crypto.randomUUID()}`;
    createdEventIds.push(lateEventId);
    const lateWebhookBody = JSON.stringify({
      eventId: lateEventId,
      eventType: 'payment.canceled',
      externalId,
    });
    const lateSig = signWebhookPayload(lateWebhookBody, env.WEBHOOK_SECRET);
    const lateWebhookRes = await request(app)
      .post('/api/webhooks/payments')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', lateSig)
      .send(lateWebhookBody);

    expect(lateWebhookRes.status).toBe(200);
    expect(lateWebhookRes.body).toEqual({ received: true, duplicated: false });

    const stillPaidRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(stillPaidRes.status).toBe(200);
    expect(stillPaidRes.body.status).toBe('PAID');

    const cancelPaidRes = await request(app).post(`/api/orders/${orderCode}/cancel`);
    expect(cancelPaidRes.status).toBe(409);

    const repayPaidRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', `idem-after-paid-${runId}-${crypto.randomUUID()}`)
      .send({ method: 'PIX' });
    expect(repayPaidRes.status).toBe(409);
  });

  it('allows retry after declined card and completes via simulate-event endpoint', async () => {
    const orderRes = await createTestOrder();
    expect(orderRes.status).toBe(201);
    const orderCode = orderRes.body.code as string;

    const declineRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', `idem-decline-${runId}-${crypto.randomUUID()}`)
      .send({
        method: 'CARD',
        card: {
          holderName: 'Lucas Andrade',
          last4: '4242',
          brand: 'visa',
          simulateOutcome: 'decline',
        },
      });

    expect(declineRes.status).toBe(201);
    expect(declineRes.body.payment.status).toBe('FAILED');
    expect(declineRes.body.order.status).toBe('FAILED');

    const retryRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', `idem-retry-${runId}-${crypto.randomUUID()}`)
      .send({
        method: 'CARD',
        card: {
          holderName: 'Lucas Andrade',
          last4: '1111',
          brand: 'mastercard',
          simulateOutcome: 'approve',
        },
      });

    expect(retryRes.status).toBe(201);
    expect(retryRes.body.payment.status).toBe('PROCESSING');
    expect(retryRes.body.order.status).toBe('AWAITING_PAYMENT');

    const paymentId = retryRes.body.payment.id as string;
    const simRes = await request(app)
      .post(`/api/payments/${paymentId}/simulate-event`)
      .send({ outcome: 'succeeded' });

    expect(simRes.status).toBe(200);
    expect(simRes.body.received).toBe(true);
    if (simRes.body.eventId) {
      createdEventIds.push(simRes.body.eventId as string);
    }

    const detailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.status).toBe('PAID');
    expect(detailRes.body.delivery?.deliveryToken).toMatch(/^[a-f0-9]{48}$/);
  });

  it('cancels an awaiting-payment order and marks pending payments as canceled', async () => {
    const orderRes = await createTestOrder();
    expect(orderRes.status).toBe(201);
    const orderCode = orderRes.body.code as string;

    const payRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', `idem-cancel-${runId}-${crypto.randomUUID()}`)
      .send({ method: 'PIX' });
    expect(payRes.status).toBe(201);

    const cancelRes = await request(app).post(`/api/orders/${orderCode}/cancel`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('CANCELED');

    const detailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.status).toBe('CANCELED');
    expect(detailRes.body.payments[0].status).toBe('CANCELED');
    expect(detailRes.body.delivery).toBeNull();

    const cancelAgainRes = await request(app).post(`/api/orders/${orderCode}/cancel`);
    expect(cancelAgainRes.status).toBe(409);
  });

  it('records full OrderEvent timeline, computes affiliate commission on PAID, and serves protected delivery download', async () => {
    const customRequestId = `req-${runId}-timeline`;
    const orderRes = await request(app)
      .post('/api/orders')
      .set('x-request-id', customRequestId)
      .send({
        productSlug: PRODUCT_SLUG,
        customerName: 'Lucas Andrade',
        customerEmail: testEmail,
        customerDocument: VALID_CPF,
        customerPhone: '11987654321',
        affiliateCode: 'PARCEIRO10',
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.headers['x-request-id']).toBe(customRequestId);
    const orderId = orderRes.body.id as string;
    const orderCode = orderRes.body.code as string;
    createdOrderIds.push(orderId);

    const deliveryBeforePaid = await request(app)
      .get(`/api/orders/${orderCode}/delivery`)
      .set('x-delivery-token', 'token-qualquer');
    expect(deliveryBeforePaid.status).toBe(403);
    expect(deliveryBeforePaid.body.error.code).toBe('DELIVERY_ACCESS_DENIED');

    const payRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', `idem-aff-${runId}-${crypto.randomUUID()}`)
      .send({ method: 'PIX' });
    expect(payRes.status).toBe(201);

    const commissionBeforePaid = await prisma.affiliateCommission.findUnique({
      where: { orderId },
    });
    expect(commissionBeforePaid).toBeNull();

    const eventId = `evt-aff-paid-${runId}-${crypto.randomUUID()}`;
    createdEventIds.push(eventId);
    const webhookBody = JSON.stringify({
      eventId,
      eventType: 'payment.succeeded',
      externalId: payRes.body.payment.externalId,
    });
    const sig = signWebhookPayload(webhookBody, env.WEBHOOK_SECRET);

    const webhookRes = await request(app)
      .post('/api/webhooks/payments')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', sig)
      .send(webhookBody);
    expect(webhookRes.status).toBe(200);

    const commission = await prisma.affiliateCommission.findUnique({
      where: { orderId },
    });
    expect(commission).not.toBeNull();
    expect(commission?.amountCents).toBe(490);
    expect(commission?.commissionBps).toBe(1000);
    expect(commission?.status).toBe('CONFIRMED');

    const detailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.delivery.downloadUrl).toBe(`/api/orders/${orderCode}/delivery`);
    const deliveryToken = detailRes.body.delivery.deliveryToken as string;

    const invalidTokenRes = await request(app)
      .get(`/api/orders/${orderCode}/delivery`)
      .set('x-delivery-token', 'token-errado');
    expect(invalidTokenRes.status).toBe(403);

    const downloadRes = await request(app)
      .get(`/api/orders/${orderCode}/delivery`)
      .set('x-delivery-token', deliveryToken);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-type']).toContain('text/plain');
    expect(downloadRes.headers['content-disposition']).toBe(
      `attachment; filename="acesso-${orderCode}.txt"`,
    );
    expect(downloadRes.text).toContain(orderCode);
    expect(downloadRes.text).toContain('Marina Vasconcelos');

    const queryDownloadRes = await request(app)
      .get(`/api/orders/${orderCode}/delivery`)
      .query({ token: deliveryToken });
    expect(queryDownloadRes.status).toBe(200);

    const afterDeliveryRes = await request(app).get(`/api/orders/${orderCode}`);
    const eventTypes = afterDeliveryRes.body.events.map((e: { type: string }) => e.type);
    expect(eventTypes).toEqual([
      'ORDER_CREATED',
      'PAYMENT_INITIATED',
      'WEBHOOK_RECEIVED',
      'PAYMENT_SUCCEEDED',
      'DELIVERY_ACCESSED',
      'DELIVERY_ACCESSED',
    ]);
  });

  it('rejects payment.succeeded webhook for expired Pix charge and does not grant delivery or commission', async () => {
    const orderRes = await createTestOrder({ affiliateCode: 'PARCEIRO10' });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.id as string;
    const orderCode = orderRes.body.code as string;

    const payRes = await request(app)
      .post(`/api/orders/${orderCode}/pay`)
      .set('Idempotency-Key', `idem-expired-pix-${runId}-${crypto.randomUUID()}`)
      .send({ method: 'PIX' });
    expect(payRes.status).toBe(201);

    const paymentId = payRes.body.payment.id as string;
    const externalId = payRes.body.payment.externalId as string;

    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        paymentPayload: {
          ...(payRes.body.payment.paymentPayload as Record<string, unknown>),
          expiresAt: new Date(Date.now() - 60_000).toISOString(),
        },
      },
    });

    const eventId = `evt-expired-pix-${runId}-${crypto.randomUUID()}`;
    createdEventIds.push(eventId);
    const webhookBody = JSON.stringify({
      eventId,
      eventType: 'payment.succeeded',
      externalId,
    });
    const sig = signWebhookPayload(webhookBody, env.WEBHOOK_SECRET);

    const webhookRes = await request(app)
      .post('/api/webhooks/payments')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', sig)
      .send(webhookBody);

    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body).toEqual({ received: true, duplicated: false });

    const detailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.status).toBe('FAILED');
    expect(detailRes.body.delivery).toBeNull();
    expect(detailRes.body.payments[0].status).toBe('FAILED');
    expect(detailRes.body.payments[0].failureReason).toBe('Cobrança Pix expirada');
    expect(detailRes.body.events.map((e: { type: string }) => e.type)).toEqual([
      'ORDER_CREATED',
      'PAYMENT_INITIATED',
      'WEBHOOK_RECEIVED',
      'PAYMENT_FAILED',
    ]);

    const commission = await prisma.affiliateCommission.findUnique({
      where: { orderId },
    });
    expect(commission).toBeNull();
  });

  it('does not generate affiliate commission when order is canceled', async () => {
    const orderRes = await createTestOrder({ affiliateCode: 'CRIADOR15' });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.id as string;
    const orderCode = orderRes.body.code as string;

    const cancelRes = await request(app).post(`/api/orders/${orderCode}/cancel`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('CANCELED');

    const commission = await prisma.affiliateCommission.findUnique({
      where: { orderId },
    });
    expect(commission).toBeNull();

    const detailRes = await request(app).get(`/api/orders/${orderCode}`);
    expect(detailRes.body.events.map((e: { type: string }) => e.type)).toEqual([
      'ORDER_CREATED',
      'ORDER_CANCELED',
    ]);
  });

  it('serves OpenAPI specification JSON and Swagger UI', async () => {
    const res = await request(app).get('/api/docs.json');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/api/orders']).toBeDefined();
    expect(res.body.paths['/api/orders/{code}/delivery']).toBeDefined();
    expect(res.body.paths['/api/webhooks/payments']).toBeDefined();

    const uiRes = await request(app).get('/api/docs/');
    expect(uiRes.status).toBe(200);
    expect(uiRes.text).toContain('swagger-ui');
  });
});
