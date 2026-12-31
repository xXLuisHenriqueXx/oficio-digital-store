import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '@/api/client';
import { listProducts, type Product } from '@/api/endpoints';
import {
  CatalogFilters,
  PRICE_RANGE_OPTIONS,
  type FacetOption,
  type PriceRangeFilter,
} from '@/components/catalog/CatalogFilters';
import { CatalogSkeleton } from '@/components/catalog/CatalogSkeleton';
import { ProductCard } from '@/components/catalog/ProductCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

interface CatalogSearch {
  q?: string;
  category?: string;
  format?: string;
  price?: PriceRangeFilter;
  sort?: SortOption;
  ref?: string;
}

const VALID_PRICE_FILTERS: readonly PriceRangeFilter[] = ['all', 'under-60', '60-100', 'over-100'];
const VALID_SORTS: readonly SortOption[] = ['featured', 'price-asc', 'price-desc', 'name-asc'];

function validateCatalogSearch(search: Record<string, unknown>): CatalogSearch {
  const q = typeof search.q === 'string' && search.q.trim() ? search.q.trim() : undefined;
  const category =
    typeof search.category === 'string' && search.category.trim()
      ? search.category.trim()
      : undefined;
  const format =
    typeof search.format === 'string' && search.format.trim() ? search.format.trim() : undefined;
  const rawPrice = typeof search.price === 'string' ? search.price : '';
  const price = VALID_PRICE_FILTERS.includes(rawPrice as PriceRangeFilter)
    ? (rawPrice as PriceRangeFilter)
    : undefined;
  const rawSort = typeof search.sort === 'string' ? search.sort : '';
  const sort = VALID_SORTS.includes(rawSort as SortOption) ? (rawSort as SortOption) : undefined;
  const ref = typeof search.ref === 'string' && search.ref.trim() ? search.ref.trim() : undefined;

  return {
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
    ...(format ? { format } : {}),
    ...(price && price !== 'all' ? { price } : {}),
    ...(sort && sort !== 'featured' ? { sort } : {}),
    ...(ref ? { ref } : {}),
  };
}

function matchesPriceRange(priceCents: number, range: PriceRangeFilter): boolean {
  if (range === 'under-60') return priceCents <= 6000;
  if (range === '60-100') return priceCents > 6000 && priceCents <= 10000;
  if (range === 'over-100') return priceCents > 10000;
  return true;
}

function buildFacets(items: Product[], pick: (item: Product) => string): FacetOption[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = pick(item);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'pt-BR'));
}

export const Route = createFileRoute('/')({
  validateSearch: validateCatalogSearch,
  component: CatalogRoute,
});

function CatalogRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedPrice: PriceRangeFilter = search.price ?? 'all';
  const selectedSort: SortOption = search.sort ?? 'featured';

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

  const categories = useMemo(() => buildFacets(products, (p) => p.category), [products]);
  const formats = useMemo(() => buildFacets(products, (p) => p.format), [products]);

  const filteredProducts = useMemo(() => {
    const term = search.q?.toLowerCase();

    const filtered = products.filter((product) => {
      if (term) {
        const haystack = [
          product.title,
          product.subtitle,
          product.category,
          product.creatorName,
          product.format,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      if (search.category && product.category !== search.category) return false;
      if (search.format && product.format !== search.format) return false;
      if (!matchesPriceRange(product.priceCents, selectedPrice)) return false;

      return true;
    });

    if (selectedSort === 'price-asc') {
      return [...filtered].sort((a, b) => a.priceCents - b.priceCents);
    }
    if (selectedSort === 'price-desc') {
      return [...filtered].sort((a, b) => b.priceCents - a.priceCents);
    }
    if (selectedSort === 'name-asc') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    }
    return filtered;
  }, [products, search.category, search.format, search.q, selectedPrice, selectedSort]);

  function updateSearch(patch: Partial<CatalogSearch>) {
    const merged: CatalogSearch = {
      ...search,
      ...patch,
    };

    void navigate({
      to: '/',
      search: {
        ...(merged.q ? { q: merged.q } : {}),
        ...(merged.category ? { category: merged.category } : {}),
        ...(merged.format ? { format: merged.format } : {}),
        ...(merged.price && merged.price !== 'all' ? { price: merged.price } : {}),
        ...(merged.sort && merged.sort !== 'featured' ? { sort: merged.sort } : {}),
        ...(merged.ref ? { ref: merged.ref } : {}),
      },
    });
  }

  function clearFilters() {
    void navigate({
      to: '/',
      search: search.ref ? { ref: search.ref } : {},
    });
  }

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (search.q) {
    activeChips.push({
      key: 'q',
      label: `Busca: "${search.q}"`,
      onRemove: () => updateSearch({ q: undefined }),
    });
  }
  if (search.category) {
    activeChips.push({
      key: 'category',
      label: search.category,
      onRemove: () => updateSearch({ category: undefined }),
    });
  }
  if (search.format) {
    activeChips.push({
      key: 'format',
      label: search.format,
      onRemove: () => updateSearch({ format: undefined }),
    });
  }
  if (selectedPrice !== 'all') {
    const priceLabel =
      PRICE_RANGE_OPTIONS.find((item) => item.value === selectedPrice)?.label ?? selectedPrice;
    activeChips.push({
      key: 'price',
      label: priceLabel,
      onRemove: () => updateSearch({ price: 'all' }),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-foreground">
            Produtos digitais
          </h1>
          <p className="text-sm text-muted-foreground">
            Guias, planilhas, templates e workshops de criadores independentes brasileiros.
          </p>
        </div>

        {search.ref && (
          <Badge variant="info" className="py-1 px-2.5">
            Indicação ativa: <span className="font-mono">{search.ref}</span>
          </Badge>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 sticky top-20">
          <CatalogFilters
            categories={categories}
            formats={formats}
            selectedCategory={search.category}
            selectedFormat={search.format}
            selectedPrice={selectedPrice}
            onSelectCategory={(category) => updateSearch({ category })}
            onSelectFormat={(format) => updateSearch({ format })}
            onSelectPrice={(price) => updateSearch({ price })}
          />
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="rounded-lg border border-border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen((open) => !open)}
                className="lg:hidden"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                Filtros
                {activeChips.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded bg-primary text-white text-[11px] tabular-nums">
                    {activeChips.length}
                  </span>
                )}
              </Button>

              <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
                {loading
                  ? 'Carregando catálogo...'
                  : `Mostrando ${filteredProducts.length} de ${products.length} produtos`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:inline">Ordenar por</span>
              <Select
                value={selectedSort}
                onValueChange={(value) => updateSearch({ sort: value as SortOption })}
              >
                <SelectTrigger aria-label="Ordenar produtos" className="h-9 w-[170px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Destaques</SelectItem>
                  <SelectItem value="price-asc">Menor preço</SelectItem>
                  <SelectItem value="price-desc">Maior preço</SelectItem>
                  <SelectItem value="name-asc">Nome (A–Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {mobileFiltersOpen && (
            <div className="lg:hidden">
              <CatalogFilters
                categories={categories}
                formats={formats}
                selectedCategory={search.category}
                selectedFormat={search.format}
                selectedPrice={selectedPrice}
                onSelectCategory={(category) => updateSearch({ category })}
                onSelectFormat={(format) => updateSearch({ format })}
                onSelectPrice={(price) => updateSearch({ price })}
              />
            </div>
          )}

          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-card hover:bg-secondary text-xs text-foreground transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3 text-muted-foreground" strokeWidth={1.5} />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-primary hover:underline px-1 cursor-pointer"
              >
                Limpar filtros
              </button>
            </div>
          )}

          {loading && <CatalogSkeleton />}

          {!loading && error && (
            <ErrorState
              title="Não foi possível carregar o catálogo"
              description={error}
              onRetry={() => void loadCatalog()}
            />
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <EmptyState
              title="Nenhum produto encontrado"
              description={
                activeChips.length > 0
                  ? 'Nenhum item corresponde aos filtros ou termo pesquisado.'
                  : 'Ainda não há produtos ativos publicados no catálogo.'
              }
              action={
                activeChips.length > 0 ? (
                  <Button type="button" variant="outline" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} affiliateRef={search.ref} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
