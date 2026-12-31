import { Link, Outlet, createRootRoute } from '@tanstack/react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';

function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-foreground hover:text-primary transition-colors"
          >
            <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-primary shrink-0" />
            <span className="font-serif text-xl font-medium tracking-[-0.01em]">
              Ofício Digital
            </span>
          </Link>

          <nav aria-label="Navegação principal" className="flex items-center gap-1 sm:gap-2">
            <Link
              to="/"
              activeProps={{ className: 'text-foreground bg-accent' }}
              inactiveProps={{
                className: 'text-muted-foreground hover:text-foreground hover:bg-secondary',
              }}
              activeOptions={{ exact: true }}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            >
              Catálogo
            </Link>
            <Link
              to="/pedidos"
              search={{ page: 1 }}
              activeProps={{ className: 'text-foreground bg-accent' }}
              inactiveProps={{
                className: 'text-muted-foreground hover:text-foreground hover:bg-secondary',
              }}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            >
              Meus pedidos
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Ofício Digital</p>
          <p>
            Ambiente de demonstração — pagamentos, webhooks e entrega digital são simulados para
            testes.
          </p>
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
          <Link to="/">Ir para o catálogo</Link>
        </Button>
      }
    />
  );
}

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundView,
});
