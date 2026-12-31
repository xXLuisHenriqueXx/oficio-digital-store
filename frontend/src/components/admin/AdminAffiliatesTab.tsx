import { AlertCircle, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { updateAdminAffiliate, type AdminAffiliate } from '@/api/admin';
import { ApiError } from '@/api/client';
import { AffiliateFormDialog } from '@/components/admin/AffiliateFormDialog';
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

function formatBpsPercent(bps: number): string {
  const percent = bps / 100;
  return `${Number.isInteger(percent) ? percent : percent.toFixed(2).replace('.', ',')}%`;
}

interface AdminAffiliatesTabProps {
  affiliates: AdminAffiliate[];
  onRefresh: () => Promise<void>;
}

export function AdminAffiliatesTab({ affiliates, onRefresh }: AdminAffiliatesTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAffiliate, setEditingAffiliate] = useState<AdminAffiliate | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function handleCreate() {
    setEditingAffiliate(null);
    setDialogOpen(true);
  }

  function handleEdit(affiliate: AdminAffiliate) {
    setEditingAffiliate(affiliate);
    setDialogOpen(true);
  }

  async function handleToggleActive(affiliate: AdminAffiliate) {
    if (togglingId) return;
    setActionError(null);
    setTogglingId(affiliate.id);

    try {
      await updateAdminAffiliate(affiliate.id, { active: !affiliate.active });
      await onRefresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Não foi possível alterar o status do afiliado.',
      );
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground tabular-nums">
          {affiliates.length}{' '}
          {affiliates.length === 1 ? 'afiliado cadastrado' : 'afiliados cadastrados'}
        </p>
        <Button type="button" onClick={handleCreate}>
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Novo afiliado
        </Button>
      </div>

      {actionError && (
        <Alert variant="destructive">
          <AlertCircle className="text-red-700" strokeWidth={1.5} />
          <AlertDescription className="text-sm opacity-100">{actionError}</AlertDescription>
        </Alert>
      )}

      {affiliates.length === 0 ? (
        <EmptyState
          title="Nenhum afiliado cadastrado"
          description="Cadastre códigos de indicação para acompanhar vendas e comissões."
          action={
            <Button type="button" onClick={handleCreate}>
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Novo afiliado
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden lg:block overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Código</TableHead>
                  <TableHead>Afiliado</TableHead>
                  <TableHead className="text-right">Comissão</TableHead>
                  <TableHead className="text-right">Vendas</TableHead>
                  <TableHead className="text-right">Volume vendido</TableHead>
                  <TableHead className="text-right">Comissão acumulada</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {affiliates.map((affiliate) => (
                  <TableRow key={affiliate.id}>
                    <TableCell className="font-mono text-xs font-semibold text-foreground">
                      {affiliate.code}
                    </TableCell>
                    <TableCell>
                      <span className="block font-medium text-foreground">{affiliate.name}</span>
                      <span className="block text-xs text-muted-foreground">{affiliate.email}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBpsPercent(affiliate.commissionBps)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {affiliate.confirmedOrdersCount}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBrl(affiliate.confirmedSalesCents)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-[#15803D]">
                      {formatBrl(affiliate.totalCommissionCents)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={affiliate.active ? 'success' : 'muted'}>
                        {affiliate.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(affiliate)}
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant={affiliate.active ? 'destructiveOutline' : 'outline'}
                          size="sm"
                          disabled={togglingId === affiliate.id}
                          onClick={() => void handleToggleActive(affiliate)}
                        >
                          {affiliate.active ? 'Desativar' : 'Reativar'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="lg:hidden space-y-3">
            {affiliates.map((affiliate) => (
              <Card key={affiliate.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {affiliate.code}
                      </span>
                      <p className="text-sm font-medium text-foreground">{affiliate.name}</p>
                      <p className="text-xs text-muted-foreground">{affiliate.email}</p>
                    </div>
                    <Badge variant={affiliate.active ? 'success' : 'muted'}>
                      {affiliate.active ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-border tabular-nums">
                    <div>
                      <span className="block text-muted-foreground">Taxa</span>
                      <span className="font-semibold text-foreground">
                        {formatBpsPercent(affiliate.commissionBps)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Vendas</span>
                      <span className="font-semibold text-foreground">
                        {affiliate.confirmedOrdersCount} ({formatBrl(affiliate.confirmedSalesCents)})
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Comissão</span>
                      <span className="font-semibold text-[#15803D]">
                        {formatBrl(affiliate.totalCommissionCents)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(affiliate)}
                      className="flex-1"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Editar
                    </Button>
                    <Button
                      type="button"
                      variant={affiliate.active ? 'destructiveOutline' : 'outline'}
                      size="sm"
                      disabled={togglingId === affiliate.id}
                      onClick={() => void handleToggleActive(affiliate)}
                      className="flex-1"
                    >
                      {affiliate.active ? 'Desativar' : 'Reativar'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <AffiliateFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        affiliate={editingAffiliate}
        onSaved={onRefresh}
      />
    </div>
  );
}
