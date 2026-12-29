import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import type { PaymentGateway } from './PaymentGateway';
import { SimulatedPaymentGateway } from './SimulatedPaymentGateway';

const simulatedGateway = new SimulatedPaymentGateway();

export function getPaymentGateway(): PaymentGateway {
  if (env.PAYMENT_GATEWAY_MODE === 'simulated') {
    return simulatedGateway;
  }

  throw new AppError(
    `Modo de gateway não suportado: ${env.PAYMENT_GATEWAY_MODE}.`,
    500,
    'UNSUPPORTED_PAYMENT_GATEWAY',
  );
}

export type {
  CardMetadataInput,
  ChargeStatusResult,
  CreateChargeInput,
  CreateChargeResult,
  PaymentGateway,
} from './PaymentGateway';
export { SimulatedPaymentGateway } from './SimulatedPaymentGateway';
