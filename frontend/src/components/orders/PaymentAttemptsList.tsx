import type { Payment } from '@/api/endpoints';
import { PaymentStatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/utils/format';

interface PaymentAttemptsListProps {
  payments: Payment[];
}

export function PaymentAttemptsList({ payments }: PaymentAttemptsListProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Tentativas de pagamento</CardTitle>
      </CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma cobrança registrada até o momento.</p>
        ) : (
          <ul className="divide-y divide-border">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {payment.method === 'PIX' ? 'Pix' : 'Cartão'}
                    </span>
                    <PaymentStatusBadge status={payment.status} />
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Criado em {formatDateTime(payment.createdAt)}
                    {payment.paidAt ? ` · Confirmado em ${formatDateTime(payment.paidAt)}` : ''}
                  </p>
                  {payment.failureReason && (
                    <p className="text-xs text-red-700">{payment.failureReason}</p>
                  )}
                </div>

                <div className="text-xs text-muted-foreground font-mono">
                  {payment.externalId ?? payment.gateway}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
