import crypto from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/config/prisma';
import { signWebhookPayload } from '../../src/domain/hmac';

const runId = crypto.randomUUID().slice(0, 8);
const VALID_CPF = '529.982.247-25';
const SEEDED_PRODUCT_SLUG = 'guia-pratico-precificacao-freelancers';

const createdUserIds: string[] = [];
const createdOrderIds: string[] = [];
const createdEventIds: string[] = [];
const createdProductIds: string[] = [];
const createdAffiliateIds: string[] = [];

afterAll(async () => {
  if (createdEventIds.length > 0) {
    await prisma.webhookEvent.deleteMany({
      where: { eventId: { in: createdEventIds } },
    });
  }

  if (createdOrderIds.length > 0) {
    await prisma.affiliateCommission.deleteMany({
      where: { orderId: { in: createdOrderIds } },
    });
    await prisma.orderEvent.deleteMany({
      where: { orderId: { in: createdOrderIds } },
    });
    await prisma.payment.deleteMany({
      where: { orderId: { in: createdOrderIds } },
    });
    await prisma.order.deleteMany({
      where: { id: { in: createdOrderIds } },
    });
  }

  if (createdProductIds.length > 0) {
    await prisma.product.deleteMany({
      where: { id: { in: createdProductIds } },
    });
  }

  if (createdAffiliateIds.length > 0) {
    await prisma.affiliate.deleteMany({
      where: { id: { in: createdAffiliateIds } },
    });
  }

  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }

  await prisma.$disconnect();
});

async function loginAs(email: string, password: string): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

describe('auth, RBAC, and admin integration', () => {
  it('registers customer ignoring role elevation, rejects duplicates, logs in, and resolves /api/auth/me', async () => {
    const email = `novo-${runId}@teste.oficiodigital.local`;

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Clara Mendes',
      email,
      password: 'SenhaSegura@123',
      role: 'ADMIN',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.token).toBeTruthy();
    expect(registerRes.body.user.email).toBe(email);
    expect(registerRes.body.user.role).toBe('CUSTOMER');
    expect(registerRes.body.user).not.toHaveProperty('passwordHash');
    createdUserIds.push(registerRes.body.user.id as string);

    const duplicateRes = await request(app).post('/api/auth/register').send({
      name: 'Clara Duplicada',
      email: email.toUpperCase(),
      password: 'SenhaSegura@123',
    });
    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.error.code).toBe('EMAIL_ALREADY_IN_USE');

    const badLoginRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'SenhaErrada@123',
    });
    expect(badLoginRes.status).toBe(401);
    expect(badLoginRes.body.error.code).toBe('INVALID_CREDENTIALS');

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'SenhaSegura@123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe('CUSTOMER');

    const meUnauthRes = await request(app).get('/api/auth/me');
    expect(meUnauthRes.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token as string}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.email).toBe(email);
    expect(meRes.body).not.toHaveProperty('passwordHash');
  });

  it('links authenticated order to userId for GET /api/me/orders while keeping guest checkout intact', async () => {
    const email = `comprador-auth-${runId}@teste.oficiodigital.local`;
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Pedro Teixeira',
      email,
      password: 'SenhaSegura@123',
    });
    expect(registerRes.status).toBe(201);
    const token = registerRes.body.token as string;
    const userId = registerRes.body.user.id as string;
    createdUserIds.push(userId);

    const authOrderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        productSlug: SEEDED_PRODUCT_SLUG,
        customerName: 'Pedro Teixeira',
        customerEmail: email,
        customerDocument: VALID_CPF,
        customerPhone: '11987654321',
      });
    expect(authOrderRes.status).toBe(201);
    expect(authOrderRes.body.userId).toBe(userId);
    createdOrderIds.push(authOrderRes.body.id as string);

    const guestOrderRes = await request(app).post('/api/orders').send({
      productSlug: SEEDED_PRODUCT_SLUG,
      customerName: 'Visitante Sem Login',
      customerEmail: `guest-${runId}@teste.oficiodigital.local`,
      customerDocument: VALID_CPF,
      customerPhone: '11987654321',
    });
    expect(guestOrderRes.status).toBe(201);
    expect(guestOrderRes.body.userId).toBeNull();
    createdOrderIds.push(guestOrderRes.body.id as string);

    const myOrdersRes = await request(app)
      .get('/api/me/orders')
      .set('Authorization', `Bearer ${token}`);
    expect(myOrdersRes.status).toBe(200);
    expect(myOrdersRes.body.data).toHaveLength(1);
    expect(myOrdersRes.body.data[0].code).toBe(authOrderRes.body.code);
    expect(myOrdersRes.body.data[0].product.slug).toBe(SEEDED_PRODUCT_SLUG);
  });

  it('enforces RBAC on /api/admin/metrics and /api/admin/products', async () => {
    const customerToken = await loginAs('cliente@oficiodigital.com.br', 'Cliente@123');
    const adminToken = await loginAs('admin@oficiodigital.com.br', 'Admin@123');

    expect((await request(app).get('/api/admin/metrics')).status).toBe(401);
    expect((await request(app).get('/api/admin/products')).status).toBe(401);

    const customerMetrics = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(customerMetrics.status).toBe(403);
    expect(customerMetrics.body.error.code).toBe('FORBIDDEN');

    const customerProducts = await request(app)
      .get('/api/admin/products')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(customerProducts.status).toBe(403);

    const adminMetrics = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminMetrics.status).toBe(200);

    const adminProducts = await request(app)
      .get('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminProducts.status).toBe(200);
  });

  it('manages product CRUD and hides deactivated products from public catalog only', async () => {
    const adminToken = await loginAs('admin@oficiodigital.com.br', 'Admin@123');
    const slug = `manual-teste-${runId}`;

    const createRes = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug,
        title: 'Manual de Operação Digital',
        subtitle: 'Guia objetivo de rotinas para pequenos estúdios',
        description:
          'Documento de referência para padronizar entregas, faturamento e atendimento em operações enxutas.',
        category: 'Operações',
        creatorName: 'Marina Vasconcelos',
        format: 'PDF',
        priceCents: 8900,
        coverColor: '#2F4858',
      });
    expect(createRes.status).toBe(201);
    const productId = createRes.body.id as string;
    createdProductIds.push(productId);

    const conflictRes = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug,
        title: 'Duplicado',
        subtitle: 'Subtítulo duplicado',
        description: 'Descrição mínima para validar conflito de slug único.',
        category: 'Operações',
        creatorName: 'Marina Vasconcelos',
        format: 'PDF',
        priceCents: 5000,
        coverColor: '#2F4858',
      });
    expect(conflictRes.status).toBe(409);

    const patchRes = await request(app)
      .patch(`/api/admin/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Manual de Operação Digital (2a ed.)',
        active: false,
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.title).toBe('Manual de Operação Digital (2a ed.)');
    expect(patchRes.body.active).toBe(false);

    const publicCatalog = await request(app).get('/api/products');
    expect(publicCatalog.status).toBe(200);
    expect(
      publicCatalog.body.some((p: { id: string }) => p.id === productId),
    ).toBe(false);

    const adminCatalog = await request(app)
      .get('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminCatalog.status).toBe(200);
    const foundInAdmin = adminCatalog.body.find((p: { id: string }) => p.id === productId);
    expect(foundInAdmin).toBeDefined();
    expect(foundInAdmin.active).toBe(false);
    expect(foundInAdmin.paidOrdersCount).toBe(0);
    expect(foundInAdmin.confirmedRevenueCents).toBe(0);
  });

  it('aggregates metrics and affiliate reports counting only PAID orders and preserving commission snapshot', async () => {
    const adminToken = await loginAs('admin@oficiodigital.com.br', 'Admin@123');
    const affiliateCode = `AF${runId.toUpperCase()}`;

    const beforeMetricsRes = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(beforeMetricsRes.status).toBe(200);
    const before = beforeMetricsRes.body;

    const affRes = await request(app)
      .post('/api/admin/affiliates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: affiliateCode,
        name: 'Afiliado Teste',
        email: `af-${runId}@teste.oficiodigital.local`,
        commissionBps: 2000,
      });
    expect(affRes.status).toBe(201);
    const affiliateId = affRes.body.id as string;
    createdAffiliateIds.push(affiliateId);

    const paidOrderRes = await request(app).post('/api/orders').send({
      productSlug: SEEDED_PRODUCT_SLUG,
      customerName: 'Comprador Pago',
      customerEmail: `paid-${runId}@teste.oficiodigital.local`,
      customerDocument: VALID_CPF,
      customerPhone: '11987654321',
      affiliateCode,
    });
    expect(paidOrderRes.status).toBe(201);
    const paidOrderId = paidOrderRes.body.id as string;
    const paidOrderCode = paidOrderRes.body.code as string;
    createdOrderIds.push(paidOrderId);

    const payRes = await request(app)
      .post(`/api/orders/${paidOrderCode}/pay`)
      .set('Idempotency-Key', `idem-admin-paid-${runId}-${crypto.randomUUID()}`)
      .send({ method: 'PIX' });
    expect(payRes.status).toBe(201);

    const eventId = `evt-admin-paid-${runId}-${crypto.randomUUID()}`;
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

    const canceledOrderRes = await request(app).post('/api/orders').send({
      productSlug: SEEDED_PRODUCT_SLUG,
      customerName: 'Comprador Cancelado',
      customerEmail: `canceled-${runId}@teste.oficiodigital.local`,
      customerDocument: VALID_CPF,
      customerPhone: '11987654321',
      affiliateCode,
    });
    expect(canceledOrderRes.status).toBe(201);
    createdOrderIds.push(canceledOrderRes.body.id as string);

    const cancelRes = await request(app).post(
      `/api/orders/${canceledOrderRes.body.code as string}/cancel`,
    );
    expect(cancelRes.status).toBe(200);

    const updateAffRes = await request(app)
      .patch(`/api/admin/affiliates/${affiliateId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ commissionBps: 1000 });
    expect(updateAffRes.status).toBe(200);
    expect(updateAffRes.body.commissionBps).toBe(1000);

    const afterMetricsRes = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(afterMetricsRes.status).toBe(200);
    const after = afterMetricsRes.body;

    expect(after.summary.totalOrders - before.summary.totalOrders).toBe(2);
    expect(after.summary.paidOrders - before.summary.paidOrders).toBe(1);
    expect(after.summary.canceledOrders - before.summary.canceledOrders).toBe(1);
    expect(after.summary.confirmedRevenueCents - before.summary.confirmedRevenueCents).toBe(4900);
    expect(
      after.summary.totalAffiliatesCommissionCents - before.summary.totalAffiliatesCommissionCents,
    ).toBe(980);
    expect(after.byPaymentMethod.PIX.count - before.byPaymentMethod.PIX.count).toBe(1);
    expect(after.byPaymentMethod.PIX.revenueCents - before.byPaymentMethod.PIX.revenueCents).toBe(
      4900,
    );

    const affiliatesRes = await request(app)
      .get('/api/admin/affiliates')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(affiliatesRes.status).toBe(200);
    const reportedAffiliate = affiliatesRes.body.find(
      (a: { id: string }) => a.id === affiliateId,
    );
    expect(reportedAffiliate).toBeDefined();
    expect(reportedAffiliate.confirmedOrdersCount).toBe(1);
    expect(reportedAffiliate.confirmedSalesCents).toBe(4900);
    expect(reportedAffiliate.totalCommissionCents).toBe(980);
  });
});
