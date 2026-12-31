import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/api/endpoints';
import { ProductCover } from '@/components/catalog/ProductCover';
import { Button } from '@/components/ui/button';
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
    <Card className="hover:border-[#CBC6BC] transition-colors flex flex-col">
      <CardContent className="p-5 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <Link
            to="/produto/$slug"
            params={{ slug: product.slug }}
            search={search}
            className="block rounded-xl"
          >
            <ProductCover
              title={product.title}
              category={product.category}
              creatorName={product.creatorName}
              format={product.format}
              coverColor={product.coverColor}
              size="md"
            />
          </Link>

          <p className="text-sm text-muted-foreground leading-relaxed">{product.subtitle}</p>
        </div>

        <div className="space-y-4">
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="block text-xs text-[#71717A]">Valor único</span>
              <span className="text-lg font-medium tabular-nums text-foreground">
                {formatBrl(product.priceCents)}
              </span>
            </div>

            <Button asChild size="default">
              <Link to="/produto/$slug" params={{ slug: product.slug }} search={search}>
                Ver detalhes
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
