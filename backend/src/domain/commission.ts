export function calculateCommissionCents(amountCents: number, commissionBps: number): number {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new RangeError('amountCents deve ser um inteiro não negativo.');
  }

  if (!Number.isInteger(commissionBps) || commissionBps < 0 || commissionBps > 10000) {
    throw new RangeError('commissionBps deve ser um inteiro entre 0 e 10000.');
  }

  return Math.round((amountCents * commissionBps) / 10000);
}
