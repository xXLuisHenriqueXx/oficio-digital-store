import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { ArrowRight, LogIn, Search } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { getMyOrders } from '@/api/auth';
import { ApiError } from '@/api/client';
import { listOrders, type OrderListResponse, type OrderStatus } from '@/api/endpoints';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { OrdersList } from '@/components/orders/OrdersList';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const VALID_STATUSES: readonly OrderStatus[] = [
  'PENDING',
  'AWAITING_PAYMENT',
  'PAID',
  'FAILED',
  'CANCELED',
];

const STATUS_TABS: Array<{ value: OrderStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'AWAITING_PAYMENT', label: 'Aguardando' },
  { value: 'PAID', label: 'Pagos' },
  { value: 'FAILED', label: 'Falhos' },
  { value: 'CANCELED', label: 'Cancelados' },
];

type OrdersScope = 'mine' | 'all';

interface OrdersSearch {
  page?: number;
  status?: OrderStatus;
  email?: string;
  scope?: OrdersScope;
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

  const scope: OrdersScope | undefined =
    search.scope === 'mine' || search.scope === 'all' ? search.scope : undefined;

  return {
    page,
    ...(status ? { status } : {}),
    ...(email ? { email } : {}),
    ...(scope ? { scope } : {}),
  };
}

export const Route = createFileRoute('/pedidos')({
  validateSearch: validateOrdersSearch,
  component: OrdersRoute,
});

function OrdersRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const activeScope: OrdersScope = isAuthenticated ? (search.scope ?? 'mine') : 'all';

  const [lookupCode, setLookupCode] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [emailFilter, setEmailFilter] = useState(search.email ?? '');

  const [result, setResult] = useState<OrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEmailFilter(search.email ?? '');
  }, [search.email]);

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      if (authLoading) return;
      setLoading(true);
      setError(null);

      try {
        const data =
          activeScope === 'mine' && isAuthenticated
            ? await getMyOrders(
                {
                  page: search.page ?? 1,
                  limit: 10,
                  status: search.status,
                },
                signal,
              )
            : await listOrders(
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
    [activeScope, authLoading, isAuthenticated, search.email, search.page, search.status],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders]);

  function handleScopeChange(nextScope: string) {
    const scope = nextScope === 'mine' ? 'mine' : 'all';
    void navigate({
      to: '/pedidos',
      search: {
        page: 1,
        scope,
        ...(search.status ? { status: search.status } : {}),
      },
    });
  }

  function handleLookupSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = lookupCode.trim().toUpperCase();

    if (!normalized) {
      setLookupError('Digite o código do pedido (ex.: OF-7K2M9P).');
      return;
    }

    setLookupError(null);
    void navigate({ to: '/pedido/$code', params: { code: normalized } });
  }

  function handleSelectStatus(nextStatus: OrderStatus | 'ALL') {
    void navigate({
      to: '/pedidos',
      search: {
        page: 1,
        ...(isAuthenticated ? { scope: activeScope } : {}),
        ...(nextStatus !== 'ALL' ? { status: nextStatus } : {}),
        ...(activeScope === 'all' && search.email ? { email: search.email } : {}),
      },
    });
  }

  function handleEmailFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = emailFilter.trim();

    void navigate({
      to: '/pedidos',
      search: {
        page: 1,
        ...(isAuthenticated ? { scope: 'all' } : {}),
        ...(search.status ? { status: search.status } : {}),
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
      },
    });
  }

  function handleResetFilters() {
    setEmailFilter('');
    void navigate({
      to: '/pedidos',
      search: {
        page: 1,
        ...(isAuthenticated ? { scope: activeScope } : {}),
      },
    });
  }

  function handlePageChange(nextPage: number) {
    void navigate({
      to: '/pedidos',
      search: {
        page: nextPage,
        ...(isAuthenticated ? { scope: activeScope } : {}),
        ...(search.status ? { status: search.status } : {}),
        ...(activeScope === 'all' && search.email ? { email: search.email } : {}),
      },
    });
  }

  const activeStatus: OrderStatus | 'ALL' = search.status ?? 'ALL';
  const hasActiveFilters = Boolean(search.status || (activeScope === 'all' && search.email));

  return (
    <div className="space-y-6">
      <PageHeader
        title={activeScope === 'mine' ? 'Minhas compras' : 'Pedidos'}
        subtitle={
          activeScope === 'mine'
            ? 'Pedidos vinculados à sua conta, ordenados do mais recente ao mais antigo.'
            : 'Consulte um pedido pelo código ou filtre o histórico de compras.'
        }
      >
        {isAuthenticated ? (
          <Tabs value={activeScope} onValueChange={handleScopeChange}>
            <TabsList>
              <TabsTrigger value="mine">Minhas compras</TabsTrigger>
              <TabsTrigger value="all">Consultar todos / por código</TabsTrigger>
            </TabsList>
          </Tabs>
        ) : (
          !authLoading && (
            <div className="rounded-lg border border-border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Entre na sua conta para acompanhar rapidamente as compras vinculadas ao seu perfil.
              </span>
              <Button asChild variant="outline" size="sm">
                <Link to="/entrar" search={{ redirect: '/pedidos' }}>
                  <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Entrar
                </Link>
              </Button>
            </div>
          )
        )}
      </PageHeader>

      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          {activeScope === 'all' && (
            <>
              <form onSubmit={handleLookupSubmit} noValidate className="space-y-1.5">
                <Label htmlFor="order-code-lookup" className="text-xs text-muted-foreground">
                  Consultar pedido por código
                </Label>
                <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-start">
                  <div className="flex-1 space-y-1">
                    <Input
                      id="order-code-lookup"
                      type="text"
                      placeholder="Ex.: OF-7K2M9P"
                      value={lookupCode}
                      onChange={(e) => {
                        setLookupCode(e.target.value.toUpperCase());
                        if (lookupError) setLookupError(null);
                      }}
                      aria-invalid={Boolean(lookupError)}
                      aria-describedby={lookupError ? 'order-code-lookup-error' : undefined}
                      className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                    />
                    {lookupError && (
                      <p id="order-code-lookup-error" className="text-xs text-red-700">
                        {lookupError}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="shrink-0">
                    <Search className="w-4 h-4" strokeWidth={1.5} />
                    Abrir pedido
                  </Button>
                </div>
              </form>

              <Separator />
            </>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filtrar pedidos por status"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STATUS_TABS.map((tab) => {
                const isActive = activeStatus === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectStatus(tab.value)}
                    className={cn(
                      'h-9 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer border',
                      isActive
                        ? 'bg-accent text-accent-foreground border-blue-200'
                        : 'bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeScope === 'all' ? (
              <form
                onSubmit={handleEmailFilterSubmit}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 lg:min-w-[340px]"
              >
                <Label htmlFor="filter-email" className="sr-only">
                  Filtrar por e-mail
                </Label>
                <Input
                  id="filter-email"
                  type="email"
                  placeholder="Filtrar por e-mail..."
                  value={emailFilter}
                  onChange={(e) => setEmailFilter(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" variant="outline" className="shrink-0">
                  Aplicar
                </Button>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                    className="shrink-0"
                  >
                    Limpar
                  </Button>
                )}
              </form>
            ) : (
              hasActiveFilters && (
                <Button type="button" variant="ghost" size="sm" onClick={handleResetFilters}>
                  Limpar filtro
                </Button>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {(loading || authLoading) && (
        <Card aria-label="Carregando lista de pedidos">
          <CardContent className="p-0 divide-y divide-border">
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

      {!loading && !authLoading && error && (
        <ErrorState
          title="Falha ao listar pedidos"
          description={error}
          onRetry={() => void loadOrders()}
        />
      )}

      {!loading && !authLoading && !error && result && result.data.length === 0 && (
        <EmptyState
          title="Nenhum pedido encontrado"
          description={
            hasActiveFilters
              ? 'Nenhum pedido corresponde aos filtros informados.'
              : activeScope === 'mine'
                ? 'Você ainda não realizou compras conectado a esta conta.'
                : 'Ainda não há pedidos registrados.'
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

      {!loading && !authLoading && !error && result && result.data.length > 0 && (
        <OrdersList
          orders={result.data}
          pagination={result.pagination}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}
