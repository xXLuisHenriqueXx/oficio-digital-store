import { Loader2, XCircle } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import type { PayOrderInput, PaymentMethod } from '@/api/endpoints';
import {
  INITIAL_CARD_FORM,
  PaymentMethodSelector,
  buildPayOrderInput,
  validateCardForm,
  type CardFieldErrors,
  type CardFormState,
} from '@/components/checkout/PaymentMethodSelector';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatBrl } from '@/utils/format';

interface RetryPaymentCardProps {
  orderCode: string;
  amountCents: number;
  isFailed: boolean;
  failureReason?: string | null;
  submitting: boolean;
  onSubmit: (input: PayOrderInput) => Promise<void>;
  cancelAction?: ReactNode;
}

export function RetryPaymentCard({
  orderCode,
  amountCents,
  isFailed,
  failureReason,
  submitting,
  onSubmit,
  cancelAction,
}: RetryPaymentCardProps) {
  const [method, setMethod] = useState<PaymentMethod>('PIX');
  const [card, setCard] = useState<CardFormState>(INITIAL_CARD_FORM);
  const [errors, setErrors] = useState<CardFieldErrors>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (method === 'CARD') {
      const cardErrors = validateCardForm(card);
      setErrors(cardErrors);
      if (Object.keys(cardErrors).length > 0) return;
    }

    await onSubmit(buildPayOrderInput(method, card));
    setErrors({});
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6 space-y-5">
        {isFailed && (
          <Alert variant="destructive">
            <XCircle className="text-red-700" strokeWidth={1.5} />
            <div className="space-y-1">
              <AlertTitle>Pagamento não concluído</AlertTitle>
              <AlertDescription>
                {failureReason ??
                  'A tentativa anterior não foi aprovada. Escolha abaixo como prefere pagar novamente.'}
              </AlertDescription>
            </div>
          </Alert>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              {isFailed ? 'Tentar pagar novamente' : 'Iniciar pagamento'}
            </h2>
            <p className="text-xs text-muted-foreground">
              Uma nova tentativa de cobrança será vinculada ao pedido{' '}
              <span className="font-mono text-foreground">{orderCode}</span>.
            </p>
          </div>

          <PaymentMethodSelector
            method={method}
            onMethodChange={(nextMethod) => {
              setMethod(nextMethod);
              if (nextMethod === 'PIX') setErrors({});
            }}
            card={card}
            onCardChange={setCard}
            errors={errors}
            onBlurCardField={(field) => {
              const validated = validateCardForm(card);
              setErrors((prev) => ({ ...prev, [field]: validated[field] }));
            }}
            disabled={submitting}
            idPrefix="retry"
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                  Iniciando cobrança...
                </>
              ) : (
                `Pagar ${formatBrl(amountCents)}`
              )}
            </Button>

            {cancelAction}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
