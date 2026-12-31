import { Prisma, type Order, type Payment, type PaymentMethod } from '@prisma/client';
import { prisma } from '../config/prisma';
import { assertOrderTransition } from '../domain/orderStateMachine';
import { AppError } from '../errors/AppError';
import { getPaymentGateway, type CardMetadataInput } from '../gateways';
import { toPublicOrder } from './order.service';

export interface PayOrderInput {
  orderCode: string;
  idempotencyKey: string;
  method: PaymentMethod;
  card?: CardMetadataInput;
}

function buildReusedPaymentResult(existingPayment: Payment, order: Order) {
  if (existingPayment.orderId !== order.id) {
    throw new AppError(
      'Idempotency-Key já utilizada em outro pedido.',
      409,
      'IDEMPOTENCY_KEY_CONFLICT',
    );
  }

  return {
    reused: true,
    order: toPublicOrder(order),
    payment: existingPayment,
  };
}

export async function payOrder(input: PayOrderInput) {
  const order = await prisma.order.findUnique({
    where: { code: input.orderCode },
  });

  if (!order) {
    throw new AppError('Pedido não encontrado.', 404, 'ORDER_NOT_FOUND');
  }

  const existingPayment = await prisma.payment.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });

  if (existingPayment) {
    return buildReusedPaymentResult(existingPayment, order);
  }

  assertOrderTransition(order.status, 'AWAITING_PAYMENT');

  const gateway = getPaymentGateway();
  const charge = await gateway.createCharge({
    orderId: order.id,
    orderCode: order.code,
    amountCents: order.amountCents,
    method: input.method,
    idempotencyKey: input.idempotencyKey,
    customer: {
      name: order.customerName,
      email: order.customerEmail,
      document: order.customerDocument,
    },
    card: input.card,
  });

  const nextOrderStatus = charge.status === 'FAILED' ? 'FAILED' : 'AWAITING_PAYMENT';
  if (nextOrderStatus === 'FAILED') {
    assertOrderTransition('AWAITING_PAYMENT', 'FAILED');
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          gateway: gateway.name,
          externalId: charge.externalId,
          method: input.method,
          status: charge.status,
          idempotencyKey: input.idempotencyKey,
          paymentPayload: charge.paymentPayload,
          failureReason: charge.failureReason ?? null,
        },
      });

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: nextOrderStatus },
      });

      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: 'PAYMENT_INITIATED',
          metadata: {
            paymentId: payment.id,
            method: payment.method,
            gateway: payment.gateway,
          },
        },
      });

      if (charge.status === 'FAILED') {
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            type: 'PAYMENT_FAILED',
            metadata: {
              paymentId: payment.id,
              reason: charge.failureReason ?? 'Pagamento recusado.',
            },
          },
        });
      }

      return { payment, updatedOrder };
    });

    return {
      reused: false,
      order: toPublicOrder(result.updatedOrder),
      payment: result.payment,
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const concurrent = await prisma.payment.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });

      if (concurrent) {
        const refreshedOrder = await prisma.order.findUniqueOrThrow({
          where: { id: order.id },
        });
        return buildReusedPaymentResult(concurrent, refreshedOrder);
      }
    }

    throw err;
  }
}
