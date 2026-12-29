import type { OrderStatus, PaymentStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  assertOrderTransition,
  assertPaymentTransition,
  canTransitionOrder,
  canTransitionPayment,
  isTerminalOrderStatus,
} from '../../src/domain/orderStateMachine';
import { AppError } from '../../src/errors/AppError';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'AWAITING_PAYMENT',
  'PAID',
  'FAILED',
  'CANCELED',
];

describe('order state machine', () => {
  it('allows valid order transitions', () => {
    const validPairs: Array<[OrderStatus, OrderStatus]> = [
      ['PENDING', 'AWAITING_PAYMENT'],
      ['PENDING', 'CANCELED'],
      ['AWAITING_PAYMENT', 'PAID'],
      ['AWAITING_PAYMENT', 'FAILED'],
      ['AWAITING_PAYMENT', 'CANCELED'],
      ['FAILED', 'AWAITING_PAYMENT'],
      ['FAILED', 'CANCELED'],
    ];

    for (const [from, to] of validPairs) {
      expect(canTransitionOrder(from, to)).toBe(true);
      expect(() => assertOrderTransition(from, to)).not.toThrow();
    }
  });

  it('blocks invalid order transitions with AppError 409', () => {
    const invalidPairs: Array<[OrderStatus, OrderStatus]> = [
      ['PENDING', 'PAID'],
      ['PENDING', 'FAILED'],
      ['PENDING', 'PENDING'],
      ['AWAITING_PAYMENT', 'PENDING'],
      ['AWAITING_PAYMENT', 'AWAITING_PAYMENT'],
      ['FAILED', 'PAID'],
      ['FAILED', 'PENDING'],
      ['FAILED', 'FAILED'],
    ];

    for (const [from, to] of invalidPairs) {
      expect(canTransitionOrder(from, to)).toBe(false);
      expect(() => assertOrderTransition(from, to)).toThrow(AppError);

      try {
        assertOrderTransition(from, to);
      } catch (err) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).code).toBe('INVALID_ORDER_TRANSITION');
      }
    }
  });

  it('treats PAID and CANCELED as terminal order statuses', () => {
    expect(isTerminalOrderStatus('PAID')).toBe(true);
    expect(isTerminalOrderStatus('CANCELED')).toBe(true);
    expect(isTerminalOrderStatus('PENDING')).toBe(false);
    expect(isTerminalOrderStatus('AWAITING_PAYMENT')).toBe(false);
    expect(isTerminalOrderStatus('FAILED')).toBe(false);

    for (const terminal of ['PAID', 'CANCELED'] as const) {
      for (const next of ALL_ORDER_STATUSES) {
        expect(canTransitionOrder(terminal, next)).toBe(false);
        expect(() => assertOrderTransition(terminal, next)).toThrow(AppError);
      }
    }
  });
});

describe('payment state machine', () => {
  it('allows valid payment transitions', () => {
    const validPairs: Array<[PaymentStatus, PaymentStatus]> = [
      ['PENDING', 'PROCESSING'],
      ['PENDING', 'SUCCEEDED'],
      ['PENDING', 'FAILED'],
      ['PENDING', 'CANCELED'],
      ['PROCESSING', 'SUCCEEDED'],
      ['PROCESSING', 'FAILED'],
      ['PROCESSING', 'CANCELED'],
    ];

    for (const [from, to] of validPairs) {
      expect(canTransitionPayment(from, to)).toBe(true);
      expect(() => assertPaymentTransition(from, to)).not.toThrow();
    }
  });

  it('blocks transitions out of terminal payment statuses with AppError 409', () => {
    const terminals: PaymentStatus[] = ['SUCCEEDED', 'FAILED', 'CANCELED'];
    const targets: PaymentStatus[] = ['PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELED'];

    for (const from of terminals) {
      for (const to of targets) {
        expect(canTransitionPayment(from, to)).toBe(false);
        expect(() => assertPaymentTransition(from, to)).toThrow(AppError);
      }
    }
  });
});
