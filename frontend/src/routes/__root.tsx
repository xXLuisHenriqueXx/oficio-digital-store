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
