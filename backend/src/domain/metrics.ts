export function calculateAverageTicketCents(
  confirmedRevenueCents: number,
  paidOrders: number,
): number {
  if (paidOrders <= 0) {
    return 0;
  }

  return Math.round(confirmedRevenueCents / paidOrders);
}

export function calculateConversionRate(paidOrders: number, totalOrders: number): number {
  if (totalOrders <= 0) {
    return 0;
  }

  return Math.round((paidOrders / totalOrders) * 10000) / 100;
}
