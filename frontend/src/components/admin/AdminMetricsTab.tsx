import type { AdminMetrics } from '@/api/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatBrl } from '@/utils/format';

interface AdminMetricsTabProps {
  metrics: AdminMetrics;
}

function formatPercent(value: number): string {
  return `${value.toFixed(2).replace('.', ',')}%`;
}

export function AdminMetricsTab({ metrics }: AdminMetricsTabProps) {
  const { summary, byPaymentMethod, topProducts } = metrics;
  const totalMethodRevenue =
    byPaymentMethod.PIX.revenueCents + byPaymentMethod.CARD.revenueCents;

  const pixShare =
    totalMethodRevenue > 0
      ? Math.round((byPaymentMethod.PIX.revenueCents / totalMethodRevenue) * 100)
      : 0;
  const cardShare =
    totalMethodRevenue > 0
      ? Math.round((byPaymentMethod.CARD.revenueCents / totalMethodRevenue) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Receita confirmada</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {formatBrl(summary.confirmedRevenueCents)}
            </p>
            <p className="text-xs text-[#15803D] font-medium">Apenas pedidos pagos</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Pedidos pagos</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">{summary.paidOrders}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {summary.totalOrders} total · {summary.pendingOrders} pend. · {summary.canceledOrders}{' '}
              canc.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Ticket médio</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {formatBrl(summary.averageTicketCents)}
            </p>
            <p className="text-xs text-muted-foreground">Média por pedido pago</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Taxa de conversão</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {formatPercent(summary.conversionRate)}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {summary.failedOrders} {summary.failedOrders === 1 ? 'pedido falho' : 'pedidos falhos'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Comissões de afiliados</p>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {formatBrl(summary.totalAffiliatesCommissionCents)}
            </p>
            <p className="text-xs text-muted-foreground">Confirmadas em pedidos pagos</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Meios de pagamento confirmados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-foreground">Pix</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {byPaymentMethod.PIX.count}{' '}
                  {byPaymentMethod.PIX.count === 1 ? 'pagamento' : 'pagamentos'} ·{' '}
                  <strong className="font-semibold text-foreground">
                    {formatBrl(byPaymentMethod.PIX.revenueCents)}
                  </strong>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#16A34A] transition-[width]"
                  style={{ width: `${pixShare}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-foreground">Cartão</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {byPaymentMethod.CARD.count}{' '}
                  {byPaymentMethod.CARD.count === 1 ? 'pagamento' : 'pagamentos'} ·{' '}
                  <strong className="font-semibold text-foreground">
                    {formatBrl(byPaymentMethod.CARD.revenueCents)}
                  </strong>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${cardShare}%` }}
                />
              </div>
            </div>

            {totalMethodRevenue === 0 && (
              <p className="text-xs text-muted-foreground pt-1">
                Ainda não há pagamentos confirmados para comparar participação por método.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Produtos com mais receita</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {topProducts.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-muted-foreground">
                Nenhum produto cadastrado no catálogo.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Vendas pagas</TableHead>
                    <TableHead className="text-right">Receita confirmada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell>
                        <span className="block font-medium text-foreground line-clamp-1">
                          {item.title}
                        </span>
                        <span className="block text-xs font-mono text-muted-foreground">
                          {item.slug}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-foreground">
                        {item.paidOrdersCount}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-foreground">
                        {formatBrl(item.confirmedRevenueCents)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
