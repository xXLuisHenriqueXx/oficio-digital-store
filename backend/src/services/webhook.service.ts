import crypto from 'node:crypto';
import type { OrderStatus, PaymentStatus } from '@prisma/client';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { signWebhookPayload, verifyWebhookSignature } from '../domain/hmac';
import {
  assertOrderTransition,
  assertPaymentTransition,
  isTerminalOrderStatus,
} from '../domain/orderStateMachine';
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
      include: { order: true },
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

    if (isTerminalOrderStatus(payment.order.status)) {
      return { received: true, duplicated: false };
    }

    const target = EVENT_TRANSITION_MAP[parsed.eventType];
    assertPaymentTransition(payment.status, target.paymentStatus);
    assertOrderTransition(payment.order.status, target.orderStatus);

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: target.paymentStatus,
        paidAt: target.paymentStatus === 'SUCCEEDED' ? new Date() : payment.paidAt,
        failureReason:
          target.paymentStatus === 'FAILED'
            ? (parsed.failureReason ?? 'Pagamento recusado pelo gateway.')
            : payment.failureReason,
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
