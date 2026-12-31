import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { listOrders, type OrderListResponse, type OrderStatus } from '@/api/endpoints';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { OrderLookupBar } from '@/components/orders/OrderLookupBar';
import { OrdersList } from '@/components/orders/OrdersList';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const VALID_STATUSES: readonly OrderStatus[] = [
  'PENDING',
  'AWAITING_PAYMENT',
  'PAID',
  'FAILED',
  'CANCELED',
];

const ALL_STATUS_VALUE = 'ALL';

const STATUS_OPTIONS: Array<{ value: typeof ALL_STATUS_VALUE | OrderStatus; label: string }> = [
  { value: ALL_STATUS_VALUE, label: 'Todos os status' },
  { value: 'PENDING', label: 'Pendente' },
  { value: 'AWAITING_PAYMENT', label: 'Aguardando pagamento' },
  { value: 'PAID', label: 'Pago' },
  { value: 'FAILED', label: 'Falha no pagamento' },
  { value: 'CANCELED', label: 'Cancelado' },
];

interface OrdersSearch {
  page?: number;
  status?: OrderStatus;
  email?: string;
}

function validateOrdersSearch(search: Record<string, unknown>): OrdersSearch {
  const parsedPage = Number(search.page);
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const rawStatus = typeof search.status === 'string' ? search.status : '';
  const status = VALID_STATUSES.includes(rawStatus as OrderStatus)
    ? (rawStatus as OrderStatus)
    : undefined;

  const rawEmail = typeof search.email === 'string' ? search.email.trim() : '';
  const email = rawEmail || undefined;

  return {
    page,
    ...(status ? { status } : {}),
    ...(email ? { email } : {}),
  };
}

export const Route = createFileRoute('/pedidos')({
  validateSearch: validateOrdersSearch,
  component: OrdersRoute,
});

function OrdersRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [emailFilter, setEmailFilter] = useState(search.email ?? '');
  const [statusFilter, setStatusFilter] = useState<typeof ALL_STATUS_VALUE | OrderStatus>(
    search.status ?? ALL_STATUS_VALUE,
  );

  const [result, setResult] = useState<OrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEmailFilter(search.email ?? '');
    setStatusFilter(search.status ?? ALL_STATUS_VALUE);
  }, [search.email, search.status]);

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      try {
        const data = await listOrders(
          {
            page: search.page ?? 1,
            limit: 10,
            status: search.status,
            email: search.email,
          },
          signal,
        );
        setResult(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Não foi possível carregar os pedidos.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [search.email, search.page, search.status],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders]);

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = emailFilter.trim();

    void navigate({
      to: '/pedidos',
      search: {
        page: 1,
        ...(statusFilter !== ALL_STATUS_VALUE ? { status: statusFilter } : {}),
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
      },
    });
  }

  function handleResetFilters() {
    setEmailFilter('');
    setStatusFilter(ALL_STATUS_VALUE);
    void navigate({
      to: '/pedidos',
      search: { page: 1 },
    });
  }

  function handlePageChange(nextPage: number) {
    void navigate({
      to: '/pedidos',
      search: {
        page: nextPage,
        ...(search.status ? { status: search.status } : {}),
        ...(search.email ? { email: search.email } : {}),
      },
    });
  }

  const hasActiveFilters = Boolean(search.status || search.email);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Meus pedidos"
        subtitle="Consulte um pedido diretamente pelo código ou filtre o histórico de compras registradas."
      />

      <OrderLookupBar
        onLookup={(code) => {
          void navigate({ to: '/pedido/$code', params: { code } });
        }}
      />

      <section className="space-y-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <form
              onSubmit={handleFilterSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5 space-y-1.5">
                <Label htmlFor="filter-email" className="text-xs text-muted-foreground">
                  Filtrar por e-mail
                </Label>
                <Input
                  id="filter-email"
                  type="email"
                  placeholder="comprador@exemplo.com"
                  value={emailFilter}
                  onChange={(e) => setEmailFilter(e.target.value)}
                />
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
                  Status
                </Label>
                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter(value as typeof ALL_STATUS_VALUE | OrderStatus)
                  }
                >
                  <SelectTrigger id="filter-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="sm:col-span-3 flex items-center gap-2">
                <Button type="submit" variant="secondary" className="flex-1">
                  Filtrar
                </Button>
                {hasActiveFilters && (
                  <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                    Limpar
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {loading && (
          <Card aria-label="Carregando lista de pedidos">
            <CardContent className="p-0 divide-y divide-[#F0EDE6]">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="p-5 flex items-center justify-between gap-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3.5 w-56 bg-secondary" />
                  </div>
                  <Skeleton className="h-6 w-24" />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {!loading && error && (
          <ErrorState
            title="Falha ao listar pedidos"
            description={error}
            onRetry={() => void loadOrders()}
          />
        )}

        {!loading && !error && result && result.data.length === 0 && (
          <EmptyState
            title="Nenhum pedido encontrado"
            description={
              hasActiveFilters
                ? 'Nenhum pedido corresponde aos filtros informados.'
                : 'Ainda não há pedidos registrados no sistema.'
            }
            action={
              hasActiveFilters ? (
                <Button type="button" variant="outline" onClick={handleResetFilters}>
                  Limpar filtros
                </Button>
              ) : (
                <Button asChild variant="link" className="px-0">
                  <Link to="/">
                    Explorar catálogo
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </Link>
                </Button>
              )
            }
          />
        )}

        {!loading && !error && result && result.data.length > 0 && (
          <OrdersList
            orders={result.data}
            pagination={result.pagination}
            onPageChange={handlePageChange}
          />
        )}
      </section>
    </div>
  );
}
