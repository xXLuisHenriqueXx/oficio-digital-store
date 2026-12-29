import crypto from 'node:crypto';
import type {
  ChargeStatusResult,
  CreateChargeInput,
  CreateChargeResult,
  PaymentGateway,
} from './PaymentGateway';

const PIX_EXPIRATION_MS = 30 * 60 * 1000;

export class SimulatedPaymentGateway implements PaymentGateway {
  public readonly name = 'simulated-gateway';
  private readonly charges = new Map<string, ChargeStatusResult>();

  async createCharge(input: CreateChargeInput): Promise<CreateChargeResult> {
    if (input.method === 'PIX') {
      const externalId = `sim_pix_${crypto.randomUUID()}`;
      const expiresAt = new Date(Date.now() + PIX_EXPIRATION_MS).toISOString();
      const amount = (input.amountCents / 100).toFixed(2);
      const pixCopyPaste = [
        '00020126580014BR.GOV.BCB.PIX',
        '0136SANDBOX-SIMULADO-OFICIO-DIGITAL',
        '520400005303986',
        `54${String(amount.length).padStart(2, '0')}${amount}`,
        '5802BR5914OFICIO DIGITAL6009SAO PAULO',
        `62${String(input.orderCode.length + 4).padStart(2, '0')}05${String(input.orderCode.length).padStart(2, '0')}${input.orderCode}`,
        '6304SIMU',
      ].join('');

      const result: CreateChargeResult = {
        externalId,
        status: 'PENDING',
        paymentPayload: {
          sandbox: true,
          pixCopyPaste,
          expiresAt,
          instructions:
            'Ambiente simulado: copie o código Pix acima ou dispare o evento de confirmação pela rota de simulação.',
        },
      };

      this.charges.set(externalId, { externalId, status: result.status });
      return result;
    }

    const externalId = `sim_card_${crypto.randomUUID()}`;
    const outcome = input.card?.simulateOutcome ?? 'pending';
    const cardSummary = input.card
      ? {
          holderName: input.card.holderName,
          last4: input.card.last4,
          brand: input.card.brand,
        }
      : undefined;

    if (outcome === 'decline') {
      const failureReason = 'Cartão recusado pelo emissor (ambiente simulado)';
      const result: CreateChargeResult = {
        externalId,
        status: 'FAILED',
        failureReason,
        paymentPayload: {
          sandbox: true,
          card: cardSummary,
          simulatedOutcome: outcome,
        },
      };

      this.charges.set(externalId, { externalId, status: 'FAILED', failureReason });
      return result;
    }

    const status = outcome === 'approve' ? 'PROCESSING' : 'PENDING';
    const result: CreateChargeResult = {
      externalId,
      status,
      paymentPayload: {
        sandbox: true,
        card: cardSummary,
        simulatedOutcome: outcome,
        instructions:
          outcome === 'approve'
            ? 'Pagamento em processamento no ambiente simulado; aguarde ou dispare o webhook payment.succeeded.'
            : 'Pagamento pendente no ambiente simulado; dispare um evento pela rota de simulação para finalizar.',
      },
    };

    this.charges.set(externalId, { externalId, status });
    return result;
  }

  async getChargeStatus(externalId: string): Promise<ChargeStatusResult> {
    return (
      this.charges.get(externalId) ?? {
        externalId,
        status: 'PENDING',
      }
    );
  }
}
