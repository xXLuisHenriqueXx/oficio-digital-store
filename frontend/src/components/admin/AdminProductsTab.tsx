import { AlertCircle, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { updateAdminProduct, type AdminProduct } from '@/api/admin';
import { ApiError } from '@/api/client';
import { ProductFormDialog } from '@/components/admin/ProductFormDialog';
import { ProductCover } from '@/components/catalog/ProductCover';
import { EmptyState } from '@/components/common/EmptyState';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatBrl } from '@/utils/format';

interface AdminProductsTabProps {
  products: AdminProduct[];
  onRefresh: () => Promise<void>;
}

export function AdminProductsTab({ products, onRefresh }: AdminProductsTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function handleCreate() {
    setEditingProduct(null);
    setDialogOpen(true);
  }

  function handleEdit(product: AdminProduct) {
    setEditingProduct(product);
    setDialogOpen(true);
  }

  async function handleToggleActive(product: AdminProduct) {
    if (togglingId) return;
    setActionError(null);
    setTogglingId(product.id);

    try {
      await updateAdminProduct(product.id, { active: !product.active });
      await onRefresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Não foi possível alterar o status do produto.',
      );
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground tabular-nums">
          {products.length} {products.length === 1 ? 'produto cadastrado' : 'produtos cadastrados'}
        </p>
        <Button type="button" onClick={handleCreate}>
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Novo produto
        </Button>
      </div>

      {actionError && (
        <Alert variant="destructive">
          <AlertCircle className="text-red-700" strokeWidth={1.5} />
          <AlertDescription className="text-sm opacity-100">{actionError}</AlertDescription>
        </Alert>
      )}

      {products.length === 0 ? (
        <EmptyState
          title="Nenhum produto cadastrado"
          description="Crie o primeiro produto digital para disponibilizá-lo na vitrine."
          action={
            <Button type="button" onClick={handleCreate}>
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Novo produto
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden lg:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Produto</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-right">Vendas pagas</TableHead>
                  <TableHead className="text-right">Receita</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProductCover
                          format={product.format}
                          coverColor={product.coverColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span className="block font-medium text-foreground line-clamp-1">
                            {product.title}
                          </span>
                          <span className="block text-xs font-mono text-muted-foreground">
                            {product.slug}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {product.category}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatBrl(product.priceCents)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {product.paidOrdersCount}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatBrl(product.confirmedRevenueCents)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.active ? 'success' : 'muted'}>
                        {product.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(product)}
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant={product.active ? 'destructiveOutline' : 'outline'}
                          size="sm"
                          disabled={togglingId === product.id}
                          onClick={() => void handleToggleActive(product)}
                        >
                          {product.active ? 'Desativar' : 'Reativar'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="lg:hidden space-y-3">
            {products.map((product) => (
              <Card key={product.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <ProductCover
                      format={product.format}
                      coverColor={product.coverColor}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground leading-snug">
                          {product.title}
                        </p>
                        <Badge variant={product.active ? 'success' : 'muted'}>
                          {product.active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono text-muted-foreground truncate">
                        {product.slug}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-border tabular-nums">
                    <div>
                      <span className="block text-muted-foreground">Preço</span>
                      <span className="font-semibold text-foreground">
                        {formatBrl(product.priceCents)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Vendas</span>
                      <span className="font-semibold text-foreground">
                        {product.paidOrdersCount}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Receita</span>
                      <span className="font-semibold text-foreground">
                        {formatBrl(product.confirmedRevenueCents)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(product)}
                      className="flex-1"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Editar
                    </Button>
                    <Button
                      type="button"
                      variant={product.active ? 'destructiveOutline' : 'outline'}
                      size="sm"
                      disabled={togglingId === product.id}
                      onClick={() => void handleToggleActive(product)}
                      className="flex-1"
                    >
                      {product.active ? 'Desativar' : 'Reativar'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editingProduct}
        onSaved={onRefresh}
      />
    </div>
  );
}
