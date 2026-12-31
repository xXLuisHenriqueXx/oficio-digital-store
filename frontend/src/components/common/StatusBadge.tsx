import type { OrderStatus, PaymentStatus } from '@/api/endpoints';
import { Badge, type BadgeProps } from '@/components/ui/badge';

type StatusVisual = {
  label: string;
  variant: NonNullable<BadgeProps['variant']>;
  dotClassName: string;
};

const ORDER_STATUS_VISUAL: Record<OrderStatus, StatusVisual> = {
  PENDING: {
    label: 'Pendente',
    variant: 'neutral',
    dotClassName: 'bg-stone-500',
  },
  AWAITING_PAYMENT: {
    label: 'Aguardando pagamento',
    variant: 'warning',
    dotClassName: 'bg-amber-600',
  },
  PAID: {
    label: 'Pago',
    variant: 'success',
    dotClassName: 'bg-emerald-700',
  },
  FAILED: {
    label: 'Falha no pagamento',
    variant: 'destructive',
    dotClassName: 'bg-red-600',
  },
  CANCELED: {
    label: 'Cancelado',
    variant: 'muted',
    dotClassName: 'bg-zinc-500',
  },
};

const PAYMENT_STATUS_VISUAL: Record<PaymentStatus, StatusVisual> = {
  PENDING: {
    label: 'Pendente',
    variant: 'warning',
    dotClassName: 'bg-amber-600',
  },
  PROCESSING: {
    label: 'Em processamento',
    variant: 'warning',
    dotClassName: 'bg-amber-600',
  },
  SUCCEEDED: {
    label: 'Confirmado',
    variant: 'success',
    dotClassName: 'bg-emerald-700',
  },
  FAILED: {
    label: 'Recusado',
    variant: 'destructive',
    dotClassName: 'bg-red-600',
  },
  CANCELED: {
    label: 'Cancelado',
    variant: 'muted',
    dotClassName: 'bg-zinc-500',
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const visual = ORDER_STATUS_VISUAL[status];
  return (
    <Badge variant={visual.variant}>
      <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${visual.dotClassName}`} />
      {visual.label}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const visual = PAYMENT_STATUS_VISUAL[status];
  return (
    <Badge variant={visual.variant} className="px-2">
      <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${visual.dotClassName}`} />
      {visual.label}
    </Badge>
  );
}
