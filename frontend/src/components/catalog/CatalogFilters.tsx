import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export type PriceRangeFilter = 'all' | 'under-60' | '60-100' | 'over-100';

export const PRICE_RANGE_OPTIONS: Array<{ value: PriceRangeFilter; label: string }> = [
  { value: 'all', label: 'Todos os preços' },
  { value: 'under-60', label: 'Até R$ 60' },
  { value: '60-100', label: 'R$ 60 a R$ 100' },
  { value: 'over-100', label: 'Acima de R$ 100' },
];

export interface FacetOption {
  value: string;
  count: number;
}

interface CatalogFiltersProps {
  categories: FacetOption[];
  formats: FacetOption[];
  selectedCategory?: string;
  selectedFormat?: string;
  selectedPrice: PriceRangeFilter;
  onSelectCategory: (category?: string) => void;
  onSelectFormat: (format?: string) => void;
  onSelectPrice: (price: PriceRangeFilter) => void;
}

export function CatalogFilters({
  categories,
  formats,
  selectedCategory,
  selectedFormat,
  selectedPrice,
  onSelectCategory,
  onSelectFormat,
  onSelectPrice,
}: CatalogFiltersProps) {
  return (
    <Card>
      <CardContent className="p-4 space-y-5">
        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-foreground">Categorias</h2>
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory(undefined)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer',
                  !selectedCategory
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                <span>Todas</span>
                <span className="tabular-nums opacity-75">
                  {categories.reduce((sum, item) => sum + item.count, 0)}
                </span>
              </button>
            </li>
            {categories.map((cat) => {
              const active = selectedCategory === cat.value;
              return (
                <li key={cat.value}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(active ? undefined : cat.value)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-accent text-accent-foreground font-medium'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    <span className="truncate">{cat.value}</span>
                    <span className="tabular-nums opacity-75">{cat.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <Separator />

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-foreground">Formato</h2>
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => onSelectFormat(undefined)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer',
                  !selectedFormat
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                <span>Todos os formatos</span>
              </button>
            </li>
            {formats.map((fmt) => {
              const active = selectedFormat === fmt.value;
              return (
                <li key={fmt.value}>
                  <button
                    type="button"
                    onClick={() => onSelectFormat(active ? undefined : fmt.value)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-accent text-accent-foreground font-medium'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    <span className="truncate">{fmt.value}</span>
                    <span className="tabular-nums opacity-75">{fmt.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <Separator />

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-foreground">Faixa de preço</h2>
          <ul className="space-y-1">
            {PRICE_RANGE_OPTIONS.map((option) => {
              const active = selectedPrice === option.value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => onSelectPrice(option.value)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-accent text-accent-foreground font-medium'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    <span>{option.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
