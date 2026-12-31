import { Link, createFileRoute } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Check, FileText, ShieldCheck } from 'lucide-react';
import { ProductCover } from '@/components/catalog/ProductCover';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useProduct } from '@/hooks/useProduct';
import { formatBrl } from '@/utils/format';

interface ProductSearch {
  ref?: string;
}

function validateProductSearch(search: Record<string, unknown>): ProductSearch {
  const raw = typeof search.ref === 'string' ? search.ref.trim() : '';
  return raw ? { ref: raw } : {};
}

export const Route = createFileRoute('/produto/$slug')({
  validateSearch: validateProductSearch,
  component: ProductDetailRoute,
});

function ProductDetailRoute() {
  const { slug } = Route.useParams();
  const { ref } = Route.useSearch();
  const refSearch = ref ? { ref } : {};
  const { product, loading, notFound, error, reload } = useProduct(slug);

  if (loading) {
    return (
      <div className="space-y-6" aria-label="Carregando detalhes do produto">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <Skeleton className="h-[260px] w-full rounded-xl" />
            <div className="space-y-3">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full bg-secondary" />
              <Skeleton className="h-4 w-5/6 bg-secondary" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <Card>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-24 w-full bg-secondary" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Produto não encontrado"
        description="O item solicitado não existe ou não está mais ativo no catálogo."
        action={
          <Button asChild variant="outline">
            <Link to="/" search={refSearch}>
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              Voltar ao catálogo
            </Link>
          </Button>
        }
      />
    );
  }

  if (error || !product) {
    return (
      <ErrorState
        title="Erro ao carregar produto"
        description={error ?? 'Produto indisponível.'}
        onRetry={() => void reload()}
        secondaryAction={
          <Button asChild variant="outline">
            <Link to="/" search={refSearch}>
              Voltar ao catálogo
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="Caminho de navegação"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Link to="/" search={refSearch} className="hover:text-foreground transition-colors">
          Catálogo
        </Link>
        <span aria-hidden="true" className="text-[#A1A1AA]">
          /
        </span>
        <span className="text-foreground truncate">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <ProductCover
            title={product.title}
            category={product.category}
            creatorName={product.creatorName}
            format={product.format}
            coverColor={product.coverColor}
            size="lg"
          />

          <div className="space-y-3">
            <h1 className="font-serif text-2xl sm:text-3xl font-normal tracking-[-0.015em] text-foreground">
              {product.title}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">{product.subtitle}</p>
          </div>

          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="text-sm font-medium text-foreground">Sobre o material</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>

              <Separator />

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#71717A]">Produtor</dt>
                  <dd className="font-medium text-foreground mt-0.5">{product.creatorName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A]">Categoria</dt>
                  <dd className="font-medium text-foreground mt-0.5">{product.category}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A]">Formato</dt>
                  <dd className="font-medium text-foreground mt-0.5">{product.format}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-8">
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-1">
                <span className="text-xs text-[#71717A]">Pagamento único</span>
                <p className="text-3xl font-medium tabular-nums text-foreground">
                  {formatBrl(product.priceCents)}
                </p>
              </div>

              <Button asChild size="lg" className="w-full">
                <Link to="/checkout/$slug" params={{ slug: product.slug }} search={refSearch}>
                  Continuar para o checkout
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
              </Button>

              <Separator />

              <div className="space-y-3">
                <h2 className="text-sm font-medium text-foreground">Como funciona a entrega</h2>
                <ul className="space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                    <span>
                      Pague via Pix ou cartão em ambiente simulado com confirmação por webhook.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                    <span>
                      Assim que o pagamento é confirmado, o token de acesso digital é liberado na
                      página do seu pedido.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="w-4 h-4 text-primary mt-0.5 shrink-0"
                      strokeWidth={1.5}
                    />
                    <span>
                      Acompanhe o histórico e o comprovante a qualquer momento pelo código do
                      pedido.
                    </span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
