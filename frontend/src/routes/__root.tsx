import { Link, Outlet, createRootRoute } from '@tanstack/react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { MarketplaceHeader } from '@/components/layout/MarketplaceHeader';
import { Button } from '@/components/ui/button';

function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <MarketplaceHeader />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">
            Ofício Digital · Marketplace de produtos digitais independentes
          </p>
          <p>Pagamentos via Pix e cartão com entrega digital imediata.</p>
        </div>
      </footer>
    </div>
  );
}

function NotFoundView() {
  return (
    <EmptyState
      title="Página não encontrada"
      description="O endereço acessado não existe nesta loja."
      action={
        <Button asChild>
          <Link to="/">Voltar ao catálogo</Link>
        </Button>
      }
    />
  );
}

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundView,
});
