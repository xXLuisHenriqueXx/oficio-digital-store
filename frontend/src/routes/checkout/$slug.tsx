import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { createOrder, payOrder, type PaymentMethod } from '@/api/endpoints';
import {
  CustomerDetailsFields,
  validateCustomerDetails,
  validateCustomerField,
  type CustomerDetailsErrors,
  type CustomerDetailsState,
} from '@/components/checkout/CustomerDetailsFields';
import { OrderSummaryCard } from '@/components/checkout/OrderSummaryCard';
import {
  INITIAL_CARD_FORM,
  PaymentMethodSelector,
  buildPayOrderInput,
  validateCardForm,
  type CardFieldErrors,
  type CardFormState,
} from '@/components/checkout/PaymentMethodSelector';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useProduct } from '@/hooks/useProduct';
import { formatBrl, onlyDigits } from '@/utils/format';

interface CheckoutSearch {
  ref?: string;
}

const CUSTOMER_FIELDS = new Set<keyof CustomerDetailsState>([
  'customerName',
  'customerEmail',
  'customerDocument',
  'customerPhone',
  'affiliateCode',
]);

function validateCheckoutSearch(search: Record<string, unknown>): CheckoutSearch {
  const raw = typeof search.ref === 'string' ? search.ref.trim() : '';
  return raw ? { ref: raw } : {};
}

export const Route = createFileRoute('/checkout/$slug')({
  validateSearch: validateCheckoutSearch,
  component: CheckoutRoute,
});

function CheckoutRoute() {
  const { slug } = Route.useParams();
  const { ref } = Route.useSearch();
  const refSearch = ref ? { ref } : {};
  const navigate = useNavigate();
  const { user } = useAuth();

  const { product, loading, notFound, error: loadError, reload } = useProduct(slug);

  const [customer, setCustomer] = useState<CustomerDetailsState>({
    customerName: user?.name ?? '',
    customerEmail: user?.email ?? '',
    customerDocument: '',
    customerPhone: '',
    affiliateCode: ref ? ref.toUpperCase() : '',
  });
  const [customerErrors, setCustomerErrors] = useState<CustomerDetailsErrors>({});

  const [method, setMethod] = useState<PaymentMethod>('PIX');
  const [card, setCard] = useState<CardFormState>(INITIAL_CARD_FORM);
  const [cardErrors, setCardErrors] = useState<CardFieldErrors>({});

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrderCode, setCreatedOrderCode] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (!user) return;
    setCustomer((prev) => ({
      ...prev,
      customerName: prev.customerName || user.name,
      customerEmail: prev.customerEmail || user.email,
    }));
  }, [user]);

  useEffect(() => {
    if (ref && !customer.affiliateCode) {
      setCustomer((prev) => ({ ...prev, affiliateCode: ref.toUpperCase() }));
    }
  }, [ref, customer.affiliateCode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || submitting) return;

    setSubmitError(null);

    if (!createdOrderCode) {
      const nextCustomerErrors = validateCustomerDetails(customer);
      const nextCardErrors = method === 'CARD' ? validateCardForm(card) : {};
      setCustomerErrors(nextCustomerErrors);
      setCardErrors(nextCardErrors);

      if (
        Object.keys(nextCustomerErrors).length > 0 ||
        Object.keys(nextCardErrors).length > 0
      ) {
        return;
      }
    } else if (method === 'CARD') {
      const nextCardErrors = validateCardForm(card);
      setCardErrors(nextCardErrors);
      if (Object.keys(nextCardErrors).length > 0) return;
    }

    setSubmitting(true);

    try {
      let orderCode = createdOrderCode;

      if (!orderCode) {
        const trimmedAffiliate = customer.affiliateCode.trim();
        const created = await createOrder({
          productSlug: product.slug,
          customerName: customer.customerName.trim(),
          customerEmail: customer.customerEmail.trim(),
          customerDocument: onlyDigits(customer.customerDocument),
          customerPhone: onlyDigits(customer.customerPhone),
          ...(trimmedAffiliate ? { affiliateCode: trimmedAffiliate } : {}),
        });
        orderCode = created.code;
        setCreatedOrderCode(created.code);
      }

      await payOrder(orderCode, buildPayOrderInput(method, card), idempotencyKey);

      await navigate({
        to: '/pedido/$code',
        params: { code: orderCode },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'INVALID_AFFILIATE_CODE') {
          setCustomerErrors((prev) => ({
            ...prev,
            affiliateCode: 'Código de indicação não encontrado ou inativo.',
          }));
        }

        if (err.fields.length > 0) {
          const nextCustomerErrors: CustomerDetailsErrors = {};
          const nextCardErrors: CardFieldErrors = {};

          for (const item of err.fields) {
            if (item.field === 'card.holderName') {
              nextCardErrors.cardHolderName = item.message;
            } else if (item.field === 'card.last4') {
              nextCardErrors.cardNumber = item.message;
            } else if (CUSTOMER_FIELDS.has(item.field as keyof CustomerDetailsState)) {
              nextCustomerErrors[item.field as keyof CustomerDetailsState] = item.message;
            }
          }

          setCustomerErrors((prev) => ({ ...prev, ...nextCustomerErrors }));
          setCardErrors((prev) => ({ ...prev, ...nextCardErrors }));
        }

        if (err.code === 'IDEMPOTENCY_KEY_CONFLICT') {
          setIdempotencyKey(crypto.randomUUID());
        }

        setSubmitError(err.message);
      } else {
        setSubmitError('Ocorreu um erro inesperado ao processar seu pedido.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6" aria-label="Carregando checkout">
        <Skeleton className="h-4 w-56" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-7 h-[520px] rounded-lg" />
          <Skeleton className="lg:col-span-5 h-60 rounded-lg" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Produto não encontrado"
        description="Não foi possível iniciar o checkout porque este produto não está disponível."
        action={
          <Button asChild variant="outline">
            <Link to="/" search={refSearch}>
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              Voltar ao catálogo
            </Link>
          </Button>
        }
      />
    );
  }

  if (loadError || !product) {
    return (
      <ErrorState
        title="Falha ao carregar o checkout"
        description={loadError ?? 'Produto indisponível.'}
        onRetry={() => void reload()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <ol
          aria-label="Etapas do pedido"
          className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        >
          <li>
            <Link
              to="/produto/$slug"
              params={{ slug: product.slug }}
              search={refSearch}
              className="hover:text-primary transition-colors"
            >
              1. Produto
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" strokeWidth={1.5} />
          </li>
          <li aria-current="step" className="font-semibold text-primary">
            2. Dados e pagamento
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" strokeWidth={1.5} />
          </li>
          <li>3. Confirmação</li>
        </ol>

        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
            Finalizar compra
          </h1>
          <p className="text-sm text-muted-foreground">
            Preencha seus dados para gerar o pagamento e liberar o acesso digital.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-20">
          <OrderSummaryCard
            product={product}
            footnote="Valor calculado exclusivamente pelo servidor no momento do pedido."
          />
        </aside>

        <Card className="order-2 lg:order-1 lg:col-span-7">
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {createdOrderCode && (
                <Alert variant="warning">
                  <AlertCircle className="text-amber-700" strokeWidth={1.5} />
                  <div className="space-y-1.5">
                    <AlertTitle>
                      Pedido <span className="font-mono">{createdOrderCode}</span> criado com
                      sucesso
                    </AlertTitle>
                    <AlertDescription className="space-y-2">
                      <p>
                        O pedido já foi registrado, mas a cobrança não foi concluída. Tente
                        novamente abaixo sem duplicar o pedido ou acompanhe na página do pedido.
                      </p>
                      <Link
                        to="/pedido/$code"
                        params={{ code: createdOrderCode }}
                        className="inline-flex items-center gap-1.5 font-medium text-amber-900 underline underline-offset-2"
                      >
                        Abrir pedido {createdOrderCode}
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Link>
                    </AlertDescription>
                  </div>
                </Alert>
              )}

              <CustomerDetailsFields
                values={customer}
                errors={customerErrors}
                onChange={setCustomer}
                onBlurField={(field) =>
                  setCustomerErrors((prev) => ({
                    ...prev,
                    [field]: validateCustomerField(field, customer),
                  }))
                }
                disabled={submitting || Boolean(createdOrderCode)}
                defaultShowAffiliate={Boolean(ref)}
              />

              <Separator />

              <PaymentMethodSelector
                method={method}
                onMethodChange={(nextMethod) => {
                  setMethod(nextMethod);
                  if (nextMethod === 'PIX') setCardErrors({});
                }}
                card={card}
                onCardChange={setCard}
                errors={cardErrors}
                onBlurCardField={(field) => {
                  const validated = validateCardForm(card);
                  setCardErrors((prev) => ({ ...prev, [field]: validated[field] }));
                }}
                disabled={submitting}
                idPrefix="checkout"
              />

              {submitError && (
                <Alert variant="destructive">
                  <AlertCircle className="text-red-700" strokeWidth={1.5} />
                  <AlertDescription className="text-sm opacity-100">{submitError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2.5">
                <Button type="submit" size="lg" disabled={submitting} className="w-full">
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                      Processando pedido...
                    </>
                  ) : createdOrderCode ? (
                    'Tentar iniciar pagamento novamente'
                  ) : (
                    `Pagar ${formatBrl(product.priceCents)}`
                  )}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={1.5} />
                  <span>Valor confirmado no servidor · Pagamento processado com idempotência</span>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
