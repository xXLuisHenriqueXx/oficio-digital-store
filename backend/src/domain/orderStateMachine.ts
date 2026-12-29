import type { OrderStatus, PaymentStatus } from '@prisma/client';
import { AppError } from '../errors/AppError';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['AWAITING_PAYMENT', 'CANCELED'],
  AWAITING_PAYMENT: ['PAID', 'FAILED', 'CANCELED'],
  FAILED: ['AWAITING_PAYMENT', 'CANCELED'],
  PAID: [],
  CANCELED: [],
};

const ALLOWED_PAYMENT_TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  PENDING: ['PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELED'],
  PROCESSING: ['SUCCEEDED', 'FAILED', 'CANCELED'],
  SUCCEEDED: [],
  FAILED: [],
  CANCELED: [],
};

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === 'PAID' || status === 'CANCELED';
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrder(from, to)) {
    throw new AppError(
      `Transição de pedido inválida: ${from} -> ${to}.`,
      409,
      'INVALID_ORDER_TRANSITION',
    );
  }
}

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  return ALLOWED_PAYMENT_TRANSITIONS[from].includes(to);
}

export function assertPaymentTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransitionPayment(from, to)) {
    throw new AppError(
      `Transição de pagamento inválida: ${from} -> ${to}.`,
      409,
      'INVALID_PAYMENT_TRANSITION',
    );
  }
}
