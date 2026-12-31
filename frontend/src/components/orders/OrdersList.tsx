import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { OrderListResponse } from '@/api/endpoints';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatBrl, formatDateTime } from '@/utils/format';

interface OrdersListProps {
  orders: OrderListResponse['data'];
  pagination: OrderListResponse['pagination'];
  onPageChange: (page: number) => void;
}

export function OrdersList({ orders, pagination, onPageChange }: OrdersListProps) {
  const currentPage = pagination.page;
  const totalPages = Math.max(1, pagination.totalPages);

  return (
    <div className="space-y-4">
      <Card className="hidden md:block overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Código</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Data</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Ação</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-mono text-xs font-semibold text-foreground">
                  {order.code}
                </TableCell>
                <TableCell>
                  <span className="block font-medium text-foreground line-clamp-1">
                    {order.product.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">{order.customerEmail}</span>
                </TableCell>
                <TableCell>
                  <StatusBadge status={order.status} />
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums text-foreground">
                  {formatBrl(order.amountCents)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatDateTime(order.createdAt)}
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    to="/pedido/$code"
                    params={{ code: order.code }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-[#1D4ED8]"
                  >
                    Abrir
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="md:hidden space-y-3">
        {orders.map((order) => (
          <Link key={order.id} to="/pedido/$code" params={{ code: order.code }} className="block">
            <Card className="hover:border-[#D1D5DB] transition-colors">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {order.code}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-sm font-medium text-foreground leading-snug">
                  {order.product.title}
                </p>
                <Separator />
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                  <span>{formatDateTime(order.createdAt)}</span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatBrl(order.amountCents)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 pt-1">
        <p className="text-xs text-muted-foreground tabular-nums">
          Página {currentPage} de {totalPages} · {pagination.total}{' '}
          {pagination.total === 1 ? 'pedido' : 'pedidos'}
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            Anterior
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Próxima
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Button>
        </div>
      </div>
    </div>
  );
}
