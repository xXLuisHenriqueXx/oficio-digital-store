import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  createAdminAffiliate,
  updateAdminAffiliate,
  type AdminAffiliate,
} from '@/api/admin';
import { ApiError } from '@/api/client';
import { FormField } from '@/components/common/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const CODE_REGEX = /^[A-Z0-9]{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AffiliateFormErrors {
  code?: string;
  name?: string;
  email?: string;
  commissionPercent?: string;
}

interface AffiliateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  affiliate: AdminAffiliate | null;
  onSaved: () => Promise<void> | void;
}

export function AffiliateFormDialog({
  open,
  onOpenChange,
  affiliate,
  onSaved,
}: AffiliateFormDialogProps) {
  const isEditing = Boolean(affiliate);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [commissionPercent, setCommissionPercent] = useState('10');
  const [active, setActive] = useState(true);

  const [errors, setErrors] = useState<AffiliateFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (affiliate) {
      setCode(affiliate.code);
      setName(affiliate.name);
      setEmail(affiliate.email);
      setCommissionPercent(String(affiliate.commissionBps / 100));
      setActive(affiliate.active);
    } else {
      setCode('');
      setName('');
      setEmail('');
      setCommissionPercent('10');
      setActive(true);
    }

    setErrors({});
    setSubmitError(null);
  }, [open, affiliate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    const nextErrors: AffiliateFormErrors = {};
    const normalizedCode = code.trim().toUpperCase();
    const parsedPercent = Number(commissionPercent.trim().replace(',', '.'));
    const commissionBps = Number.isFinite(parsedPercent) ? Math.round(parsedPercent * 100) : NaN;

    if (!isEditing && !CODE_REGEX.test(normalizedCode)) {
      nextErrors.code = 'Use de 3 a 20 caracteres alfanuméricos (sem espaços).';
    }
    if (name.trim().length < 2) {
      nextErrors.name = 'Informe o nome do afiliado.';
    }
    if (!isEditing && !EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Informe um e-mail válido.';
    }
    if (!Number.isInteger(commissionBps) || commissionBps < 100 || commissionBps > 5000) {
      nextErrors.commissionPercent = 'Informe um percentual entre 1% e 50%.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (affiliate) {
        await updateAdminAffiliate(affiliate.id, {
          name: name.trim(),
          commissionBps,
          active,
        });
      } else {
        await createAdminAffiliate({
          code: normalizedCode,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          commissionBps,
          active,
        });
      }

      await onSaved();
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Não foi possível salvar o afiliado.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar afiliado' : 'Novo afiliado'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Ajuste nome, percentual de comissão ou status. Comissões já confirmadas mantêm o percentual original.'
              : 'Cadastre um código de indicação para rastrear vendas e comissões automaticamente.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField
            id="aff-code"
            label="Código"
            hint={isEditing ? 'O código não pode ser alterado após a criação.' : 'Ex.: PARCEIRO20'}
            error={errors.code}
          >
            {(a11y) => (
              <Input
                {...a11y}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="PARCEIRO20"
                className="font-mono uppercase"
                disabled={submitting || isEditing}
              />
            )}
          </FormField>

          <FormField id="aff-name" label="Nome" error={errors.name}>
            {(a11y) => (
              <Input
                {...a11y}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome do parceiro"
                disabled={submitting}
              />
            )}
          </FormField>

          <FormField
            id="aff-email"
            label="E-mail"
            hint={isEditing ? 'O e-mail não pode ser alterado após o cadastro.' : undefined}
            error={errors.email}
          >
            {(a11y) => (
              <Input
                {...a11y}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="parceiro@exemplo.com"
                disabled={submitting || isEditing}
              />
            )}
          </FormField>

          <FormField
            id="aff-commission"
            label="Comissão (%)"
            hint="Entre 1% e 50%. Alterações valem apenas para novos pagamentos confirmados."
            error={errors.commissionPercent}
          >
            {(a11y) => (
              <Input
                {...a11y}
                inputMode="decimal"
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
                placeholder="15"
                className="tabular-nums"
                disabled={submitting}
              />
            )}
          </FormField>

          <div className="flex items-center justify-between rounded-md border border-border bg-[#F9FAFB] px-3.5 py-2.5">
            <div className="space-y-0.5">
              <Label htmlFor="aff-active">Código ativo no checkout</Label>
              <p className="text-xs text-muted-foreground">
                Códigos inativos são recusados em novos pedidos.
              </p>
            </div>
            <Switch
              id="aff-active"
              checked={active}
              onCheckedChange={setActive}
              disabled={submitting}
            />
          </div>

          {submitError && (
            <Alert variant="destructive">
              <AlertCircle className="text-red-700" strokeWidth={1.5} />
              <AlertDescription className="text-sm opacity-100">{submitError}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
              {isEditing ? 'Salvar alterações' : 'Criar afiliado'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
