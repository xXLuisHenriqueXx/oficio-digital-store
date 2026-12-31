import { CheckCircle2, Download } from 'lucide-react';
import type { OrderDetail } from '@/api/endpoints';
import { CopyableField } from '@/components/common/CopyableField';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatBrl, formatDateTime } from '@/utils/format';

function downloadDigitalReceipt(order: OrderDetail) {
  if (!order.delivery) return;

  const lines = [
    'OFÍCIO DIGITAL — COMPROVANTE DE ACESSO DIGITAL',
    '==============================================',
    '',
    `Pedido: ${order.code}`,
    `Produto: ${order.product.title}`,
    `Produtor: ${order.product.creatorName}`,
    `Formato: ${order.product.format}`,
    `Valor pago: ${formatBrl(order.amountCents)}`,
    `Comprador: ${order.customerName} (${order.customerEmail})`,
    '',
    `Token de acesso: ${order.delivery.deliveryToken}`,
    `Link simulado: ${order.delivery.accessUrl}`,
    '',
    order.delivery.instructions,
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `oficio-digital-${order.code}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

interface DeliveryAccessCardProps {
  order: OrderDetail;
  paidAt?: string | null;
}

export function DeliveryAccessCard({ order, paidAt }: DeliveryAccessCardProps) {
  if (order.status !== 'PAID' || !order.delivery) {
    return null;
  }

  return (
    <Card className="border-emerald-200 bg-emerald-50/50">
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="text-base font-medium text-foreground">Acesso ao produto liberado</h2>
            <p className="text-sm text-muted-foreground">
              Pagamento confirmado{paidAt ? ` em ${formatDateTime(paidAt)}` : ''}. Seu token
              exclusivo de entrega já está disponível abaixo.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-4">
          <CopyableField
            id="delivery-token"
            label="Token de acesso digital"
            value={order.delivery.deliveryToken}
            copyLabel="Copiar token"
            buttonVariant="outline"
          />

          <p className="text-xs text-muted-foreground leading-relaxed">
            {order.delivery.instructions}
          </p>

          <div>
            <Button type="button" onClick={() => downloadDigitalReceipt(order)}>
              <Download className="w-4 h-4" strokeWidth={1.5} />
              Baixar comprovante e acesso (.txt)
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
