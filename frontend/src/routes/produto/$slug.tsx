import { Link, createFileRoute } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  FileDown,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { listProducts, type Product } from '@/api/endpoints';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ProductCover } from '@/components/catalog/ProductCover';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useProduct } from '@/hooks/useProduct';
import { formatBrl } from '@/utils/format';

interface ProductSearch {
  ref?: string;
}

function validateProductSearch(search: Record<string, unknown>): ProductSearch {
  const raw = typeof search.ref === 'string' ? search.ref.trim() : '';
  return raw ? { ref: raw } : {};
}

function getCreatorInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

function buildIncludedItems(product: Product): string[] {
  const formatLower = product.format.toLowerCase();
  const formatItem = formatLower.includes('figma')
    ? 'Arquivo editável no Figma pronto para duplicar e personalizar'
    : formatLower.includes('gravação')
      ? `Acesso completo ao material (${product.format})`
      : formatLower.includes('planilha')
        ? `Arquivos prontos para uso e adaptação (${product.format})`
        : `Conteúdo digital completo no formato ${product.format}`;

  return [
    formatItem,
    'Acesso digital imediato liberado na página do pedido após confirmação',
    'Token exclusivo de entrega e comprovante de compra em arquivo texto',
    'Pagamento único, sem mensalidades ou renovação automática',
  ];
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
  const { copied, copy } = useCopyToClipboard();
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    listProducts(controller.signal)
      .then((items) => {
        setRelatedProducts(items.filter((item) => item.slug !== slug).slice(0, 3));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRelatedProducts([]);
        }
      });

    return () => controller.abort();
  }, [slug]);

  if (loading) {
    return (
      <div className="space-y-6" aria-label="Carregando detalhes do produto">
        <Skeleton className="h-4 w-56" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <Skeleton className="aspect-[16/9] w-full rounded-lg" />
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full rounded-lg" />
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

  const includedItems = buildIncludedItems(product);

  return (
    <div className="space-y-10">
      <div className="space-y-5">
        <nav
          aria-label="Caminho de navegação"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-muted-foreground"
        >
          <Link to="/" search={refSearch} className="hover:text-primary transition-colors">
            Catálogo
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" strokeWidth={1.5} />
          <Link
            to="/"
            search={{ category: product.category, ...refSearch }}
            className="hover:text-primary transition-colors"
          >
            {product.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" strokeWidth={1.5} />
          <span className="text-foreground font-medium truncate max-w-[260px] sm:max-w-md">
            {product.title}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <Card>
              <CardContent className="p-5 sm:p-6 space-y-5">
                <ProductCover
                  format={product.format}
                  coverColor={product.coverColor}
                  size="lg"
                />

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{product.category}</Badge>
                    <Badge variant="success">Entrega imediata</Badge>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-foreground leading-tight">
                    {product.title}
                  </h1>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    {product.subtitle}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-semibold text-foreground">Sobre o material</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {product.description}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-semibold text-foreground">O que está incluso</h2>
                <ul className="space-y-2.5 text-sm text-foreground">
                  {includedItems.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div
                  aria-hidden="true"
                  className="w-11 h-11 rounded-full bg-secondary border border-border flex items-center justify-center text-sm font-semibold text-foreground shrink-0"
                >
                  {getCreatorInitials(product.creatorName)}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-muted-foreground">Criador independente</p>
                  <p className="text-sm font-semibold text-foreground">{product.creatorName}</p>
                  <p className="text-xs text-muted-foreground">
                    {product.category} · {product.format}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-20">
            <Card>
              <CardContent className="p-5 sm:p-6 space-y-5">
                <div className="space-y-1">
                  <p className="text-3xl font-bold tabular-nums text-foreground">
                    {formatBrl(product.priceCents)}
                  </p>
                  <p className="text-xs text-[#15803D] font-medium">
                    Pagamento único · Entrega digital imediata
                  </p>
                </div>

                <div className="space-y-2.5">
                  <Button asChild size="lg" className="w-full">
                    <Link
                      to="/checkout/$slug"
                      params={{ slug: product.slug }}
                      search={refSearch}
                    >
                      Comprar agora
                      <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => void copy(window.location.href)}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-[#16A34A]" strokeWidth={1.5} />
                        Link copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" strokeWidth={1.5} />
                        Copiar link
                      </>
                    )}
                  </Button>
                </div>

                <Separator />

                <ul className="space-y-3 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <Zap className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" strokeWidth={1.5} />
                    <span>Aprovação rápida no Pix ou cartão, sem cadastro obrigatório.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileDown
                      className="w-4 h-4 text-primary mt-0.5 shrink-0"
                      strokeWidth={1.5}
                    />
                    <span>Download do comprovante e token exclusivo direto na página do pedido.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="w-4 h-4 text-primary mt-0.5 shrink-0"
                      strokeWidth={1.5}
                    />
                    <span>Acompanhe cada etapa da transação pelo código do pedido.</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-foreground">Mais produtos no catálogo</h2>
            <Link
              to="/"
              search={refSearch}
              className="text-xs font-medium text-primary hover:underline"
            >
              Ver catálogo completo
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} affiliateRef={ref} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
