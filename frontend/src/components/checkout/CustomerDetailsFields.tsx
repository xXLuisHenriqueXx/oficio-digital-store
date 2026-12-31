import { Plus, Tag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/ui/input';
import {
  formatCpfInput,
  formatPhoneInput,
  isValidBrazilianPhone,
  isValidCpf,
} from '@/utils/format';

export interface CustomerDetailsState {
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  affiliateCode: string;
}

export type CustomerDetailsErrors = Partial<Record<keyof CustomerDetailsState, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AFFILIATE_REGEX = /^[A-Za-z0-9_-]{2,24}$/;

export function validateCustomerField(
  field: keyof CustomerDetailsState,
  values: CustomerDetailsState,
): string | undefined {
  switch (field) {
    case 'customerName':
      return values.customerName.trim().length < 2 ? 'Informe seu nome completo.' : undefined;
    case 'customerEmail':
      return !EMAIL_REGEX.test(values.customerEmail.trim())
        ? 'Informe um e-mail válido.'
        : undefined;
    case 'customerDocument':
      return !isValidCpf(values.customerDocument) ? 'Informe um CPF válido.' : undefined;
    case 'customerPhone':
      return !isValidBrazilianPhone(values.customerPhone)
        ? 'Informe um telefone com DDD (10 ou 11 dígitos).'
        : undefined;
    case 'affiliateCode': {
      const trimmed = values.affiliateCode.trim();
      if (!trimmed) return undefined;
      return !AFFILIATE_REGEX.test(trimmed)
        ? 'Use de 2 a 24 caracteres (letras, números, hífen ou underline).'
        : undefined;
    }
  }
}

export function validateCustomerDetails(values: CustomerDetailsState): CustomerDetailsErrors {
  const fields: Array<keyof CustomerDetailsState> = [
    'customerName',
    'customerEmail',
    'customerDocument',
    'customerPhone',
    'affiliateCode',
  ];

  const errors: CustomerDetailsErrors = {};
  for (const field of fields) {
    const message = validateCustomerField(field, values);
    if (message) errors[field] = message;
  }
  return errors;
}

interface CustomerDetailsFieldsProps {
  values: CustomerDetailsState;
  errors: CustomerDetailsErrors;
  onChange: (next: CustomerDetailsState) => void;
  onBlurField: (field: keyof CustomerDetailsState) => void;
  disabled?: boolean;
  defaultShowAffiliate?: boolean;
}

export function CustomerDetailsFields({
  values,
  errors,
  onChange,
  onBlurField,
  disabled = false,
  defaultShowAffiliate = false,
}: CustomerDetailsFieldsProps) {
  const [showAffiliate, setShowAffiliate] = useState(
    defaultShowAffiliate || Boolean(values.affiliateCode.trim()),
  );

  useEffect(() => {
    if (defaultShowAffiliate || values.affiliateCode.trim() || errors.affiliateCode) {
      setShowAffiliate(true);
    }
  }, [defaultShowAffiliate, values.affiliateCode, errors.affiliateCode]);

  return (
    <fieldset className="space-y-4" disabled={disabled}>
      <legend className="text-sm font-semibold text-foreground">Dados do comprador</legend>

      <FormField id="customerName" label="Nome completo" error={errors.customerName}>
        {(a11y) => (
          <Input
            {...a11y}
            name="customerName"
            type="text"
            autoComplete="name"
            placeholder="Ex.: Lucas Andrade"
            value={values.customerName}
            onChange={(e) => onChange({ ...values, customerName: e.target.value })}
            onBlur={() => onBlurField('customerName')}
          />
        )}
      </FormField>

      <FormField id="customerEmail" label="E-mail" error={errors.customerEmail}>
        {(a11y) => (
          <Input
            {...a11y}
            name="customerEmail"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={values.customerEmail}
            onChange={(e) => onChange({ ...values, customerEmail: e.target.value })}
            onBlur={() => onBlurField('customerEmail')}
          />
        )}
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField id="customerDocument" label="CPF" error={errors.customerDocument}>
          {(a11y) => (
            <Input
              {...a11y}
              name="customerDocument"
              type="text"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={values.customerDocument}
              onChange={(e) =>
                onChange({ ...values, customerDocument: formatCpfInput(e.target.value) })
              }
              onBlur={() => onBlurField('customerDocument')}
              className="tabular-nums"
            />
          )}
        </FormField>

        <FormField id="customerPhone" label="Telefone" error={errors.customerPhone}>
          {(a11y) => (
            <Input
              {...a11y}
              name="customerPhone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 98765-4321"
              value={values.customerPhone}
              onChange={(e) =>
                onChange({ ...values, customerPhone: formatPhoneInput(e.target.value) })
              }
              onBlur={() => onBlurField('customerPhone')}
              className="tabular-nums"
            />
          )}
        </FormField>
      </div>

      {!showAffiliate ? (
        <button
          type="button"
          onClick={() => setShowAffiliate(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          Tenho um código de indicação
        </button>
      ) : (
        <div className="rounded-md border border-border bg-[#F9FAFB] p-3.5">
          <FormField
            id="affiliateCode"
            label="Código de indicação"
            optional
            error={errors.affiliateCode}
          >
            {(a11y) => (
              <div className="relative flex items-center">
                <Tag
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 pointer-events-none"
                  strokeWidth={1.5}
                />
                <Input
                  {...a11y}
                  name="affiliateCode"
                  type="text"
                  placeholder="Ex.: PARCEIRO10 ou CRIADOR15"
                  value={values.affiliateCode}
                  onChange={(e) =>
                    onChange({ ...values, affiliateCode: e.target.value.toUpperCase() })
                  }
                  onBlur={() => onBlurField('affiliateCode')}
                  className="pl-8 font-mono uppercase placeholder:font-sans placeholder:normal-case bg-card"
                />
              </div>
            )}
          </FormField>
        </div>
      )}
    </fieldset>
  );
}
