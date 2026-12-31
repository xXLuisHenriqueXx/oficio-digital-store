import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { Search, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

export function MarketplaceHeader() {
  const navigate = useNavigate();
  const locationSearch = useRouterState({
    select: (state) => state.location.search as Record<string, unknown>,
  });

  const currentQuery = typeof locationSearch.q === 'string' ? locationSearch.q : '';
  const activeRef =
    typeof locationSearch.ref === 'string' && locationSearch.ref.trim()
      ? locationSearch.ref.trim()
      : undefined;

  const [query, setQuery] = useState(currentQuery);

  useEffect(() => {
    setQuery(currentQuery);
  }, [currentQuery]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();

    void navigate({
      to: '/',
      search: {
        ...(trimmed ? { q: trimmed } : {}),
        ...(activeRef ? { ref: activeRef } : {}),
      },
    });
  }

  function handleClear() {
    setQuery('');
    void navigate({
      to: '/',
      search: {
        ...(activeRef ? { ref: activeRef } : {}),
      },
    });
  }

  return (
    <>
      <div className="bg-[#111827] text-[#D1D5DB] text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-center sm:justify-between gap-4">
          <span>Ambiente de testes — pagamentos e webhooks simulados</span>
          <span className="hidden sm:inline text-[#9CA3AF]">
            Cupons de demonstração: PARCEIRO10 · CRIADOR15
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap md:flex-nowrap items-center justify-between gap-3 md:gap-6">
          <Link
            to="/"
            search={activeRef ? { ref: activeRef } : {}}
            className="inline-flex items-center gap-2.5 text-foreground hover:text-primary transition-colors shrink-0"
          >
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-md bg-primary text-white flex items-center justify-center shrink-0"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" fill="currentColor" />
                <rect
                  x="9"
                  y="2.5"
                  width="4.5"
                  height="4.5"
                  rx="1"
                  fill="currentColor"
                  fillOpacity="0.55"
                />
                <rect
                  x="2.5"
                  y="9"
                  width="4.5"
                  height="4.5"
                  rx="1"
                  fill="currentColor"
                  fillOpacity="0.55"
                />
                <rect x="9" y="9" width="4.5" height="4.5" rx="1" fill="currentColor" />
              </svg>
            </span>
            <span className="text-base font-semibold tracking-[-0.02em]">Ofício Digital</span>
          </Link>

          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="order-3 md:order-2 w-full md:flex-1 md:max-w-xl"
          >
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                strokeWidth={1.5}
              />
              <input
                type="search"
                aria-label="Buscar produtos no catálogo"
                placeholder="Buscar por produto, categoria ou criador..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-[#F9FAFB] focus:bg-card pl-9 pr-9 text-sm text-foreground placeholder:text-[#6B7280] transition-colors focus-visible:border-primary"
              />
              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 p-1 rounded text-[#6B7280] hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>
          </form>

          <nav
            aria-label="Navegação principal"
            className="order-2 md:order-3 flex items-center gap-1 shrink-0"
          >
            <Link
              to="/"
              search={activeRef ? { ref: activeRef } : {}}
              activeProps={{ className: 'text-accent-foreground bg-accent' }}
              inactiveProps={{
                className: 'text-muted-foreground hover:text-foreground hover:bg-secondary',
              }}
              activeOptions={{ exact: true }}
              className="px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Catálogo
            </Link>
            <Link
              to="/pedidos"
              search={{ page: 1 }}
              activeProps={{ className: 'text-accent-foreground bg-accent' }}
              inactiveProps={{
                className: 'text-muted-foreground hover:text-foreground hover:bg-secondary',
              }}
              className="px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Pedidos
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
