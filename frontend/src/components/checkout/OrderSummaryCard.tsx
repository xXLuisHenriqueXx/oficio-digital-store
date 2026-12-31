import { Link } from '@tanstack/react-router';
import { Lock } from 'lucide-react';
import type * as React from 'react';
import type { ProductSummary } from '@/api/endpoints';
import { ProductCover } from '@/components/catalog/ProductCover';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatBrl } from '@/utils/format';

interface OrderSummaryCardProps {
  product: ProductSummary;
  amountCents?: number;
  title?: string;
  linkToProduct?: boolean;
  footnote?: string;
  footer?: React.ReactNode;
}

export function OrderSummaryCard({
  product,
  amountCents,
  title = 'Resumo do pedido',
  linkToProduct = false,
  footnote,
  footer,
}: OrderSummaryCardProps) {
  const totalCents = amountCents ?? product.priceCents;

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-start gap-4">
          <ProductCover
            title={product.title}
            category={product.category}
            creatorName={product.creatorName}
            format={product.format}
            coverColor={product.coverColor}
            size="sm"
          />
          <div className="min-w-0 space-y-1">
            {linkToProduct ? (
              <Link
                to="/produto/$slug"
                params={{ slug: product.slug }}
                className="text-sm font-medium text-foreground hover:text-primary leading-snug transition-colors block"
              >
                {product.title}
              </Link>
            ) : (
              <p className="text-sm font-medium text-foreground leading-snug">{product.title}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Por {product.creatorName} · {product.format}
            </p>
          </div>
        </div>

        <Separator />

        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatBrl(totalCents)}</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between font-medium text-foreground pt-1">
            <span>Total</span>
            <span className="text-lg tabular-nums">{formatBrl(totalCents)}</span>
          </div>
        </div>

        {footnote && (
          <div className="flex items-center gap-2 text-xs text-[#71717A]">
            <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
            <span>{footnote}</span>
          </div>
        )}

        {footer}
      </CardContent>
    </Card>
  );
}
