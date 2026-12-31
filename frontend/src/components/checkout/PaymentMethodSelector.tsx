import { CreditCard, QrCode } from 'lucide-react';
import type { CardSimulateOutcome, PayOrderInput, PaymentMethod } from '@/api/endpoints';
import { FormField } from '@/components/common/FormField';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  detectCardBrand,
  extractSafeCardMetadata,
  formatCardNumberDisplay,
  onlyDigits,
} from '@/utils/format';

export interface CardFormState {
  holderName: string;
  cardNumber: string;
  brand: string;
  simulateOutcome: CardSimulateOutcome;
}

export interface CardFieldErrors {
  cardHolderName?: string;
  cardNumber?: string;
}

export const INITIAL_CARD_FORM: CardFormState = {
  holderName: '',
  cardNumber: '',
  brand: 'visa',
  simulateOutcome: 'pending',
};

export function validateCardForm(card: CardFormState): CardFieldErrors {
  const errors: CardFieldErrors = {};

  if (card.holderName.trim().length < 2) {
    errors.cardHolderName = 'Informe o nome como aparece no cartão.';
  }

  if (onlyDigits(card.cardNumber).length < 4) {
    errors.cardNumber = 'Informe os 4 últimos dígitos ou um número fictício de teste.';
  }

  return errors;
}

export function buildPayOrderInput(method: PaymentMethod, card: CardFormState): PayOrderInput {
  if (method === 'PIX') {
    return { method: 'PIX' };
  }

  const { last4, brand } = extractSafeCardMetadata(card.cardNumber, card.brand);
  return {
    method: 'CARD',
    card: {
      holderName: card.holderName.trim(),
      last4,
      brand,
      simulateOutcome: card.simulateOutcome,
    },
  };
}

const BRAND_OPTIONS = [
  { value: 'visa', label: 'Visa' },
  { value: 'mastercard', label: 'Mastercard' },
  { value: 'elo', label: 'Elo' },
  { value: 'amex', label: 'Amex' },
];

interface PaymentMethodSelectorProps {
  method: PaymentMethod;
  onMethodChange: (method: PaymentMethod) => void;
  card: CardFormState;
  onCardChange: (next: CardFormState) => void;
  errors: CardFieldErrors;
  onBlurCardField?: (field: keyof CardFieldErrors) => void;
  disabled?: boolean;
  idPrefix?: string;
}

export function PaymentMethodSelector({
  method,
  onMethodChange,
  card,
  onCardChange,
  errors,
  onBlurCardField,
  disabled = false,
  idPrefix = 'pay',
}: PaymentMethodSelectorProps) {
  const pixOptionId = `${idPrefix}-method-pix`;
  const cardOptionId = `${idPrefix}-method-card`;
  const holderId = `${idPrefix}-card-holder`;
  const numberId = `${idPrefix}-card-number`;
  const brandId = `${idPrefix}-card-brand`;
  const outcomeId = `${idPrefix}-card-outcome`;

  return (
    <fieldset className="space-y-4" disabled={disabled}>
      <legend className="text-sm font-semibold text-foreground">Forma de pagamento</legend>

      <RadioGroup
        value={method}
        onValueChange={(value) => onMethodChange(value as PaymentMethod)}
        disabled={disabled}
        className="grid-cols-1 sm:grid-cols-2"
      >
        <label
          htmlFor={pixOptionId}
          className={cn(
            'flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors',
            method === 'PIX'
              ? 'border-primary bg-accent/60'
              : 'border-border bg-card hover:border-[#D1D5DB]',
          )}
        >
          <RadioGroupItem id={pixOptionId} value="PIX" className="mt-0.5" />
          <QrCode
            className={cn(
              'w-4 h-4 mt-0.5 shrink-0',
              method === 'PIX' ? 'text-[#16A34A]' : 'text-[#6B7280]',
            )}
            strokeWidth={1.5}
          />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">Pix</span>
              <Badge variant="success" className="text-[11px] px-1.5 py-0">
                Imediato
              </Badge>
            </div>
            <span className="block text-xs text-muted-foreground">
              QR Code e código copia-e-cola
            </span>
          </div>
        </label>

        <label
          htmlFor={cardOptionId}
          className={cn(
            'flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors',
            method === 'CARD'
              ? 'border-primary bg-accent/60'
              : 'border-border bg-card hover:border-[#D1D5DB]',
          )}
        >
          <RadioGroupItem id={cardOptionId} value="CARD" className="mt-0.5" />
          <CreditCard
            className={cn(
              'w-4 h-4 mt-0.5 shrink-0',
              method === 'CARD' ? 'text-primary' : 'text-[#6B7280]',
            )}
            strokeWidth={1.5}
          />
          <div className="space-y-1">
            <span className="block text-sm font-medium text-foreground">Cartão de crédito</span>
            <span className="block text-xs text-muted-foreground">
              Dados fictícios de teste
            </span>
          </div>
        </label>
      </RadioGroup>

      {method === 'PIX' ? (
        <div className="rounded-md border border-border bg-[#F9FAFB] p-3.5 text-sm text-muted-foreground leading-relaxed">
          O QR Code e o código Pix copia-e-cola são gerados na próxima etapa com validade de 30
          minutos. Assim que o pagamento é confirmado, o acesso digital é liberado.
        </div>
      ) : (
        <div className="rounded-md border border-border bg-[#F9FAFB] p-4 space-y-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Use apenas dados fictícios: somente nome do titular, bandeira e os 4 dígitos finais são
            enviados à API. Nenhum número completo ou CVV é transmitido.
          </p>

          <FormField id={holderId} label="Nome impresso no cartão" error={errors.cardHolderName}>
            {(a11y) => (
              <Input
                {...a11y}
                type="text"
                autoComplete="cc-name"
                placeholder="Ex.: Lucas Andrade"
                value={card.holderName}
                onChange={(e) => onCardChange({ ...card, holderName: e.target.value })}
                onBlur={() => onBlurCardField?.('cardHolderName')}
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <FormField
                id={numberId}
                label="Número fictício ou 4 últimos dígitos"
                hint="Somente os 4 últimos dígitos serão enviados."
                error={errors.cardNumber}
              >
                {(a11y) => (
                  <Input
                    {...a11y}
                    type="text"
                    inputMode="numeric"
                    placeholder="4242 ou 4111 1111 1111 4242"
                    value={card.cardNumber}
                    onChange={(e) => {
                      const formatted = formatCardNumberDisplay(e.target.value);
                      const digits = onlyDigits(formatted);
                      onCardChange({
                        ...card,
                        cardNumber: formatted,
                        brand: digits.length >= 6 ? detectCardBrand(digits) : card.brand,
                      });
                    }}
                    onBlur={() => onBlurCardField?.('cardNumber')}
                    className="tabular-nums"
                  />
                )}
              </FormField>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={brandId} className="block">
                Bandeira
              </Label>
              <Select
                value={card.brand}
                onValueChange={(value) => onCardChange({ ...card, brand: value })}
                disabled={disabled}
              >
                <SelectTrigger id={brandId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BRAND_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={outcomeId} className="block">
              Cenário simulado no emissor
            </Label>
            <Select
              value={card.simulateOutcome}
              onValueChange={(value) =>
                onCardChange({
                  ...card,
                  simulateOutcome: value as CardSimulateOutcome,
                })
              }
              disabled={disabled}
            >
              <SelectTrigger id={outcomeId}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Aguardar confirmação via webhook</SelectItem>
                <SelectItem value="approve">Aprovar imediatamente (em processamento)</SelectItem>
                <SelectItem value="decline">Simular recusa do emissor</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </fieldset>
  );
}
