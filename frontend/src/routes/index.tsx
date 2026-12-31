import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { listProducts, type Product } from '@/api/endpoints';
import { CatalogSkeleton } from '@/components/catalog/CatalogSkeleton';
import { ProductCard } from '@/components/catalog/ProductCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';

interface CatalogSearch {
  ref?: string;
}

function validateCatalogSearch(search: Record<string, unknown>): CatalogSearch {
  const raw = typeof search.ref === 'string' ? search.ref.trim() : '';
  return raw ? { ref: raw } : {};
}

export const Route = createFileRoute('/')({
  validateSearch: validateCatalogSearch,
  component: CatalogRoute,
});

function CatalogRoute() {
  const { ref } = Route.useSearch();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await listProducts(signal);
      setProducts(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(
        err instanceof ApiError ? err.message : 'Não foi possível carregar o catálogo agora.',
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Catálogo de produtos digitais"
        subtitle="Guias práticos, modelos editáveis e workshops produzidos por criadores independentes brasileiros. Acesso liberado assim que o pagamento é confirmado."
      >
        {ref && (
          <Badge variant="default" className="py-1 px-3 text-muted-foreground font-normal">
            Código de indicação aplicado:
            <span className="font-mono font-medium text-foreground">{ref}</span>
          </Badge>
        )}
      </PageHeader>

      {loading && <CatalogSkeleton />}

      {!loading && error && (
        <ErrorState
          title="Falha ao carregar o catálogo"
          description={error}
          onRetry={() => void loadCatalog()}
        />
      )}

      {!loading && !error && products.length === 0 && (
        <EmptyState
          title="Nenhum produto disponível no momento"
          description="O catálogo ainda não possui obras ativas publicadas."
        />
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} affiliateRef={ref} />
          ))}
        </div>
      )}
    </div>
  );
}
