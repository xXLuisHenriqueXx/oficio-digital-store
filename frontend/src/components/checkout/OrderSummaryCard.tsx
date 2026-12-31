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
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3.5">
          <ProductCover format={product.format} coverColor={product.coverColor} size="sm" />
          <div className="min-w-0 space-y-0.5">
            {linkToProduct ? (
              <Link
                to="/produto/$slug"
                params={{ slug: product.slug }}
                className="text-sm font-semibold text-foreground hover:text-primary leading-snug transition-colors block"
              >
                {product.title}
              </Link>
            ) : (
              <p className="text-sm font-semibold text-foreground leading-snug">{product.title}</p>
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
          <div className="flex items-center justify-between font-semibold text-foreground pt-1">
            <span>Total</span>
            <span className="text-lg font-bold tabular-nums">{formatBrl(totalCents)}</span>
          </div>
        </div>

        {footnote && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
            <span>{footnote}</span>
          </div>
        )}

        {footer}
      </CardContent>
    </Card>
  );
}
