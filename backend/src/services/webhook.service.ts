import crypto from 'node:crypto';
import type { OrderStatus, PaymentStatus } from '@prisma/client';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { calculateCommissionCents } from '../domain/commission';
import { signWebhookPayload, verifyWebhookSignature } from '../domain/hmac';
import {
  assertOrderTransition,
  assertPaymentTransition,
  isTerminalOrderStatus,
} from '../domain/orderStateMachine';
import { isPixExpired } from '../domain/pixExpiration';
import { AppError } from '../errors/AppError';

export const paymentWebhookSchema = z.object({
  eventId: z.string().trim().min(1, 'eventId é obrigatório.'),
  eventType: z.enum(['payment.succeeded', 'payment.failed', 'payment.canceled']),
  externalId: z.string().trim().min(1, 'externalId é obrigatório.'),
  failureReason: z.string().trim().min(1).max(300).optional(),
});

export type PaymentWebhookPayload = z.infer<typeof paymentWebhookSchema>;

const EVENT_TRANSITION_MAP: Record<
  PaymentWebhookPayload['eventType'],
  { paymentStatus: PaymentStatus; orderStatus: OrderStatus }
> = {
  'payment.succeeded': { paymentStatus: 'SUCCEEDED', orderStatus: 'PAID' },
  'payment.failed': { paymentStatus: 'FAILED', orderStatus: 'FAILED' },
  'payment.canceled': { paymentStatus: 'CANCELED', orderStatus: 'CANCELED' },
};

const PIX_EXPIRED_REASON = 'Cobrança Pix expirada';

export interface ProcessWebhookInput {
  rawBody: string | Buffer;
  signature: string;
  body: unknown;
}

export async function processPaymentWebhook(input: ProcessWebhookInput) {
  if (!verifyWebhookSignature(input.rawBody, input.signature, env.WEBHOOK_SECRET)) {
    throw new AppError('Assinatura do webhook inválida.', 401, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const parsed = paymentWebhookSchema.parse(input.body);

  return prisma.$transaction(async (tx) => {
    const existingEvent = await tx.webhookEvent.findUnique({
      where: { eventId: parsed.eventId },
    });

    if (existingEvent) {
      return { received: true, duplicated: true };
    }

    const payment = await tx.payment.findFirst({
      where: { externalId: parsed.externalId },
      include: {
        order: {
          include: {
            affiliate: true,
          },
        },
      },
    });

    if (!payment) {
      throw new AppError('Pagamento não encontrado.', 404, 'PAYMENT_NOT_FOUND');
    }

    await tx.webhookEvent.create({
      data: {
        gateway: payment.gateway,
        eventId: parsed.eventId,
        eventType: parsed.eventType,
        payload: parsed,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: payment.order.id,
        type: 'WEBHOOK_RECEIVED',
        metadata: {
          eventId: parsed.eventId,
          eventType: parsed.eventType,
          externalId: parsed.externalId,
        },
      },
    });

    if (isTerminalOrderStatus(payment.order.status)) {
      return { received: true, duplicated: false };
    }

    if (
      parsed.eventType === 'payment.succeeded' &&
      payment.method === 'PIX' &&
      isPixExpired(payment.paymentPayload)
    ) {
      assertPaymentTransition(payment.status, 'FAILED');
      assertOrderTransition(payment.order.status, 'FAILED');

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          failureReason: PIX_EXPIRED_REASON,
        },
      });

      await tx.order.update({
        where: { id: payment.order.id },
        data: { status: 'FAILED' },
      });

      await tx.orderEvent.create({
        data: {
          orderId: payment.order.id,
          type: 'PAYMENT_FAILED',
          metadata: {
            paymentId: payment.id,
            reason: PIX_EXPIRED_REASON,
          },
        },
      });

      return { received: true, duplicated: false };
    }

    const target = EVENT_TRANSITION_MAP[parsed.eventType];
    assertPaymentTransition(payment.status, target.paymentStatus);
    assertOrderTransition(payment.order.status, target.orderStatus);

    const failureReason =
      target.paymentStatus === 'FAILED'
        ? (parsed.failureReason ?? 'Pagamento recusado pelo gateway.')
        : payment.failureReason;

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: target.paymentStatus,
        paidAt: target.paymentStatus === 'SUCCEEDED' ? new Date() : payment.paidAt,
        failureReason,
      },
    });

    await tx.order.update({
      where: { id: payment.order.id },
      data: {
        status: target.orderStatus,
        deliveryToken:
          target.orderStatus === 'PAID'
            ? crypto.randomBytes(24).toString('hex')
            : payment.order.deliveryToken,
      },
    });

    if (parsed.eventType === 'payment.succeeded') {
      await tx.orderEvent.create({
        data: {
          orderId: payment.order.id,
          type: 'PAYMENT_SUCCEEDED',
          metadata: {
            paymentId: payment.id,
            method: payment.method,
          },
        },
      });

      if (payment.order.affiliateId && payment.order.affiliate) {
        await tx.affiliateCommission.create({
          data: {
            orderId: payment.order.id,
            affiliateId: payment.order.affiliateId,
            amountCents: calculateCommissionCents(
              payment.order.amountCents,
              payment.order.affiliate.commissionBps,
            ),
            commissionBps: payment.order.affiliate.commissionBps,
            status: 'CONFIRMED',
          },
        });
      }
    } else if (parsed.eventType === 'payment.failed') {
      await tx.orderEvent.create({
        data: {
          orderId: payment.order.id,
          type: 'PAYMENT_FAILED',
          metadata: {
            paymentId: payment.id,
            reason: failureReason,
          },
        },
      });
    } else {
      await tx.orderEvent.create({
        data: {
          orderId: payment.order.id,
          type: 'ORDER_CANCELED',
          metadata: {
            paymentId: payment.id,
            source: 'webhook',
          },
        },
      });
    }

    return { received: true, duplicated: false };
  });
}

export interface SimulatePaymentEventInput {
  paymentId: string;
  outcome: 'succeeded' | 'failed' | 'canceled';
  failureReason?: string;
}

export async function simulatePaymentEvent(input: SimulatePaymentEventInput) {
  if (env.PAYMENT_GATEWAY_MODE !== 'simulated') {
    throw new AppError('Rota não encontrada.', 404, 'ROUTE_NOT_FOUND');
  }

  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
  });

  if (!payment || !payment.externalId) {
    throw new AppError('Pagamento não encontrado.', 404, 'PAYMENT_NOT_FOUND');
  }

  const eventId = `sim_evt_${crypto.randomUUID()}`;
  const payload: PaymentWebhookPayload = {
    eventId,
    eventType: `payment.${input.outcome}`,
    externalId: payment.externalId,
    ...(input.failureReason ? { failureReason: input.failureReason } : {}),
  };

  const rawBody = JSON.stringify(payload);
  const signature = signWebhookPayload(rawBody, env.WEBHOOK_SECRET);

  const result = await processPaymentWebhook({
    rawBody,
    signature,
    body: payload,
  });

  return {
    ...result,
    eventId,
  };
}
