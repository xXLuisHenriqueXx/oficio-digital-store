import {
  CheckCircle2,
  CreditCard,
  Download,
  FilePlus2,
  Webhook,
  XCircle,
} from 'lucide-react';
import type { OrderEvent, OrderEventType } from '@/api/endpoints';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/utils/format';

const EVENT_CONFIG: Record<
  OrderEventType,
  {
    label: string;
    icon: typeof FilePlus2;
    toneClass: string;
  }
> = {
  ORDER_CREATED: {
    label: 'Pedido criado',
    icon: FilePlus2,
    toneClass: 'bg-blue-50 text-primary border-blue-200',
  },
  PAYMENT_INITIATED: {
    label: 'Pagamento iniciado',
    icon: CreditCard,
    toneClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  WEBHOOK_RECEIVED: {
    label: 'Webhook recebido',
    icon: Webhook,
    toneClass: 'bg-gray-100 text-gray-700 border-gray-200',
  },
  PAYMENT_SUCCEEDED: {
    label: 'Pagamento confirmado',
    icon: CheckCircle2,
    toneClass: 'bg-green-50 text-[#16A34A] border-green-200',
  },
  PAYMENT_FAILED: {
    label: 'Falha no pagamento',
    icon: XCircle,
    toneClass: 'bg-red-50 text-red-700 border-red-200',
  },
  ORDER_CANCELED: {
    label: 'Pedido cancelado',
    icon: XCircle,
    toneClass: 'bg-gray-100 text-gray-600 border-gray-200',
  },
  DELIVERY_ACCESSED: {
    label: 'Acesso digital baixado',
    icon: Download,
    toneClass: 'bg-green-50 text-[#15803D] border-green-200',
  },
};

function formatEventDetail(event: OrderEvent): string | null {
  const meta = event.metadata;
  if (!meta) return null;

  switch (event.type) {
    case 'ORDER_CREATED': {
      const affiliate = typeof meta.affiliateCode === 'string' ? meta.affiliateCode : null;
      return affiliate ? `Código de indicação: ${affiliate}` : null;
    }
    case 'PAYMENT_INITIATED': {
      const method = meta.method === 'PIX' ? 'Pix' : meta.method === 'CARD' ? 'Cartão' : null;
      return method ? `Método selecionado: ${method}` : null;
    }
    case 'WEBHOOK_RECEIVED': {
      const eventType = typeof meta.eventType === 'string' ? meta.eventType : null;
      const eventId = typeof meta.eventId === 'string' ? meta.eventId.slice(0, 18) : null;
      if (eventType && eventId) return `${eventType} (${eventId})`;
      return eventType;
    }
    case 'PAYMENT_SUCCEEDED': {
      const method = meta.method === 'PIX' ? 'Pix' : meta.method === 'CARD' ? 'Cartão' : null;
      return method ? `Confirmado via ${method}` : null;
    }
    case 'PAYMENT_FAILED':
      return typeof meta.reason === 'string' ? meta.reason : null;
    case 'ORDER_CANCELED':
      return meta.source === 'webhook' ? 'Cancelado via gateway' : 'Cancelado pelo comprador';
    case 'DELIVERY_ACCESSED':
      return meta.via === 'header' ? 'Download autenticado via token' : 'Download via link';
  }
}

interface OrderTimelineProps {
  events: OrderEvent[];
}

export function OrderTimeline({ events }: OrderTimelineProps) {
  if (events.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Histórico do pedido</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="relative space-y-4">
          {events.map((event, index) => {
            const config = EVENT_CONFIG[event.type];
            const Icon = config.icon;
            const detail = formatEventDetail(event);
            const isLast = index === events.length - 1;

            return (
              <li key={event.id} className="relative flex items-start gap-3">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[13px] top-7 bottom-[-16px] w-px bg-border"
                  />
                )}

                <span
                  aria-hidden="true"
                  className={`relative z-10 w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${config.toneClass}`}
                >
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                </span>

                <div className="min-w-0 flex-1 pt-0.5 space-y-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{config.label}</p>
                    <time className="text-xs text-muted-foreground tabular-nums">
                      {formatDateTime(event.createdAt)}
                    </time>
                  </div>
                  {detail && (
                    <p className="text-xs text-muted-foreground break-words">{detail}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
