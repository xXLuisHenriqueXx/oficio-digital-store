import type { PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';

export interface CardMetadataInput {
  holderName: string;
  last4: string;
  brand: string;
  simulateOutcome?: 'approve' | 'decline' | 'pending';
}

export interface CreateChargeInput {
  orderId: string;
  orderCode: string;
  amountCents: number;
  method: PaymentMethod;
  idempotencyKey: string;
  customer: {
    name: string;
    email: string;
    document: string;
  };
  card?: CardMetadataInput;
}

export interface CreateChargeResult {
  externalId: string;
  status: Extract<PaymentStatus, 'PENDING' | 'PROCESSING' | 'FAILED'>;
  paymentPayload: Prisma.InputJsonValue;
  failureReason?: string;
}

export interface ChargeStatusResult {
  externalId: string;
  status: PaymentStatus;
  failureReason?: string;
}

export interface PaymentGateway {
  readonly name: string;
  createCharge(input: CreateChargeInput): Promise<CreateChargeResult>;
  getChargeStatus(externalId: string): Promise<ChargeStatusResult>;
}
