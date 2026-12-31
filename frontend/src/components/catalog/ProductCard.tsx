import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Product } from '@/api/endpoints';
import { ProductCover } from '@/components/catalog/ProductCover';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatBrl } from '@/utils/format';

interface ProductCardProps {
  product: Product;
  affiliateRef?: string;
}

export function ProductCard({ product, affiliateRef }: ProductCardProps) {
  const search = affiliateRef ? { ref: affiliateRef } : {};

  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      search={search}
      className="group block h-full rounded-lg"
    >
      <Card className="h-full flex flex-col hover:border-[#D1D5DB] hover:shadow-sm transition-colors">
        <CardContent className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <ProductCover format={product.format} coverColor={product.coverColor} size="md" />

            <div className="space-y-1">
              <span className="block text-xs font-medium text-muted-foreground">
                {product.category}
              </span>
              <h2 className="text-sm font-semibold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                {product.title}
              </h2>
              <p className="text-xs text-[#6B7280]">Por {product.creatorName}</p>
            </div>
          </div>

          <div className="space-y-3">
            <Separator />
            <div className="flex items-end justify-between gap-2">
              <div className="space-y-1">
                <span className="block text-xl font-bold tabular-nums text-foreground leading-none">
                  {formatBrl(product.priceCents)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Acesso imediato
                </span>
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:text-[#1D4ED8] transition-colors">
                Ver detalhes
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
