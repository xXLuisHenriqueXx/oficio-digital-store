import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getAdminAffiliates,
  getAdminMetrics,
  getAdminProducts,
  type AdminAffiliate,
  type AdminMetrics,
  type AdminProduct,
} from '@/api/admin';
import { ApiError } from '@/api/client';
import { AdminAffiliatesTab } from '@/components/admin/AdminAffiliatesTab';
import { AdminMetricsTab } from '@/components/admin/AdminMetricsTab';
import { AdminProductsTab } from '@/components/admin/AdminProductsTab';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';

type AdminTab = 'overview' | 'products' | 'affiliates';

interface AdminSearch {
  tab?: AdminTab;
}

const VALID_TABS: readonly AdminTab[] = ['overview', 'products', 'affiliates'];

function validateAdminSearch(search: Record<string, unknown>): AdminSearch {
  const raw = typeof search.tab === 'string' ? search.tab : '';
  return VALID_TABS.includes(raw as AdminTab) ? { tab: raw as AdminTab } : { tab: 'overview' };
}

export const Route = createFileRoute('/admin')({
  validateSearch: validateAdminSearch,
  component: AdminRoute,
});

function AdminRoute() {
  const { tab = 'overview' } = Route.useSearch();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [affiliates, setAffiliates] = useState<AdminAffiliate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      void navigate({
        to: '/entrar',
        search: { redirect: '/admin' },
        replace: true,
      });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const loadAdminData = useCallback(
    async (options: { silent?: boolean; signal?: AbortSignal } = {}) => {
      if (!isAuthenticated || !isAdmin) return;

      if (options.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [metricsData, productsData, affiliatesData] = await Promise.all([
          getAdminMetrics(options.signal),
          getAdminProducts(options.signal),
          getAdminAffiliates(options.signal),
        ]);
        setMetrics(metricsData);
        setProducts(productsData);
        setAffiliates(affiliatesData);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível carregar os dados administrativos.',
        );
      } finally {
        if (!options.signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [isAdmin, isAuthenticated],
  );

  useEffect(() => {
    if (authLoading || !isAuthenticated || !isAdmin) return;
    const controller = new AbortController();
    void loadAdminData({ signal: controller.signal });
    return () => controller.abort();
  }, [authLoading, isAdmin, isAuthenticated, loadAdminData]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="space-y-6" aria-label="Verificando acesso administrativo">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-lg" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Card className="max-w-lg">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-700 mt-0.5 shrink-0" strokeWidth={1.5} />
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-foreground">Acesso restrito</h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Esta área é exclusiva para administradores da loja.
              </p>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link to="/">Voltar ao catálogo</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Painel administrativo"
        subtitle="Métricas financeiras, gestão do catálogo e relatório de afiliados."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || refreshing}
            onClick={() => void loadAdminData({ silent: true })}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              strokeWidth={1.5}
            />
            Atualizar dados
          </Button>
        }
      />

      {loading && (
        <div className="space-y-6" aria-label="Carregando painel administrativo">
          <Skeleton className="h-10 w-72" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-lg" />
        </div>
      )}

      {!loading && error && (
        <ErrorState
          title="Falha ao carregar o painel"
          description={error}
          onRetry={() => void loadAdminData()}
        />
      )}

      {!loading && !error && metrics && (
        <Tabs
          value={tab}
          onValueChange={(nextTab) => {
            void navigate({
              to: '/admin',
              search: { tab: nextTab as AdminTab },
            });
          }}
        >
          <TabsList>
            <TabsTrigger value="overview">Visão geral</TabsTrigger>
            <TabsTrigger value="products">Produtos ({products.length})</TabsTrigger>
            <TabsTrigger value="affiliates">Afiliados ({affiliates.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <AdminMetricsTab metrics={metrics} />
          </TabsContent>

          <TabsContent value="products">
            <AdminProductsTab
              products={products}
              onRefresh={() => loadAdminData({ silent: true })}
            />
          </TabsContent>

          <TabsContent value="affiliates">
            <AdminAffiliatesTab
              affiliates={affiliates}
              onRefresh={() => loadAdminData({ silent: true })}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
