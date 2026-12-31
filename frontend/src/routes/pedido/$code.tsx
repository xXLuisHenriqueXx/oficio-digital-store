import { Link, createFileRoute } from '@tanstack/react-router';
import { AlertCircle, ArrowLeft, CreditCard, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '@/api/client';
import {
  cancelOrder,
  payOrder,
  simulatePaymentEvent,
  type CardPaymentPayload,
  type PayOrderInput,
  type Payment,
  type PixPaymentPayload,
  type WebhookSimulateOutcome,
} from '@/api/endpoints';
import { OrderSummaryCard } from '@/components/checkout/OrderSummaryCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DeliveryAccessCard } from '@/components/orders/DeliveryAccessCard';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { PaymentAttemptsList } from '@/components/orders/PaymentAttemptsList';
import { PixPaymentPanel } from '@/components/orders/PixPaymentPanel';
import { RetryPaymentCard } from '@/components/orders/RetryPaymentCard';
import { WebhookSimulatorCard } from '@/components/orders/WebhookSimulatorCard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrder } from '@/hooks/useOrder';
import { formatDateTime } from '@/utils/format';

export const Route = createFileRoute('/pedido/$code')({
  component: OrderStatusRoute,
});

function isPixPayload(payload: Payment['paymentPayload']): payload is PixPaymentPayload {
  return Boolean(payload && typeof payload === 'object' && 'pixCopyPaste' in payload);
}

function isCardPayload(payload: Payment['paymentPayload']): payload is CardPaymentPayload {
  return Boolean(payload && typeof payload === 'object' && 'card' in payload);
}

function formatCardBrand(brand: string): string {
  const labels: Record<string, string> = {
    visa: 'Visa',
    mastercard: 'Mastercard',
    elo: 'Elo',
    amex: 'Amex',
  };
  return labels[brand.toLowerCase()] ?? brand;
}

interface CancelOrderControlProps {
  confirming: boolean;
  canceling: boolean;
  onStartConfirm: () => void;
  onAbortConfirm: () => void;
  onConfirmCancel: () => void;
}

function CancelOrderControl({
  confirming,
  canceling,
  onStartConfirm,
  onAbortConfirm,
  onConfirmCancel,
}: CancelOrderControlProps) {
  if (!confirming) {
    return (
      <Button
        type="button"
        variant="destructiveOutline"
        size="sm"
        onClick={onStartConfirm}
      >
        Cancelar pedido
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      <span className="text-foreground font-medium">Confirmar cancelamento deste pedido?</span>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={canceling}
        onClick={onConfirmCancel}
      >
        {canceling ? 'Cancelando...' : 'Sim, cancelar'}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={canceling}
        onClick={onAbortConfirm}
      >
        Manter pedido
      </Button>
    </div>
  );
}

function OrderStatusRoute() {
  const { code } = Route.useParams();
  const { order, loading, refreshing, notFound, error, reload } = useOrder(code);

  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [simulatingOutcome, setSimulatingOutcome] = useState<WebhookSimulateOutcome | null>(null);
  const [retryingPayment, setRetryingPayment] = useState(false);

  async function handleCancel() {
    if (!order || canceling) return;
    setActionError(null);
    setCanceling(true);

    try {
      await cancelOrder(order.code);
      setConfirmingCancel(false);
      await reload(true);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Não foi possível cancelar o pedido.',
      );
    } finally {
      setCanceling(false);
    }
  }

  async function handleSimulate(
    paymentId: string,
    outcome: WebhookSimulateOutcome,
    customReason?: string,
  ) {
    if (simulatingOutcome) return;
    setActionError(null);
    setSimulatingOutcome(outcome);

    try {
      await simulatePaymentEvent(paymentId, {
        outcome,
        ...(outcome === 'failed'
          ? { failureReason: customReason ?? 'Pagamento recusado via simulação de webhook.' }
          : {}),
      });
      await reload(true);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Falha ao simular evento de webhook.',
      );
    } finally {
      setSimulatingOutcome(null);
    }
  }

  async function handleRetryPayment(input: PayOrderInput) {
    if (!order || retryingPayment) return;
    setActionError(null);
    setRetryingPayment(true);

    try {
      await payOrder(order.code, input, crypto.randomUUID());
      await reload(true);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Não foi possível iniciar uma nova tentativa.',
      );
    } finally {
      setRetryingPayment(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6" aria-label="Carregando pedido">
        <Skeleton className="h-4 w-44" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Pedido não encontrado"
        description={`Não encontramos nenhum pedido com o código ${code}. Confira se o código foi digitado corretamente.`}
        action={
          <>
            <Button asChild>
              <Link to="/pedidos" search={{ page: 1 }}>
                Consultar pedidos
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                Voltar ao catálogo
              </Link>
            </Button>
          </>
        }
      />
    );
  }

  if (error || !order) {
    return (
      <ErrorState
        title="Erro ao carregar pedido"
        description={error ?? 'Não foi possível carregar este pedido.'}
        onRetry={() => void reload(false)}
      />
    );
  }

  const latestPayment = order.payments[0] ?? null;
  const succeededPayment = order.payments.find((p) => p.status === 'SUCCEEDED') ?? null;
  const canCancel =
    order.status === 'PENDING' ||
    order.status === 'AWAITING_PAYMENT' ||
    order.status === 'FAILED';
  const showSimulator =
    latestPayment !== null &&
    latestPayment.gateway === 'simulated-gateway' &&
    (latestPayment.status === 'PENDING' || latestPayment.status === 'PROCESSING');

  const cancelControl = canCancel ? (
    <CancelOrderControl
      confirming={confirmingCancel}
      canceling={canceling}
      onStartConfirm={() => setConfirmingCancel(true)}
      onAbortConfirm={() => setConfirmingCancel(false)}
      onConfirmCancel={() => void handleCancel()}
    />
  ) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pedidos"
          search={{ page: 1 }}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          Voltar para pedidos
        </Link>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={() => void reload(true)}
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
            strokeWidth={1.5}
          />
          Atualizar status
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Código do pedido</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground">
                    {order.code}
                  </h1>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Criado em {formatDateTime(order.createdAt)}
                </p>
              </div>
            </CardContent>
          </Card>

          {actionError && (
            <Alert variant="destructive">
              <AlertCircle className="text-red-700" strokeWidth={1.5} />
              <AlertDescription className="text-sm opacity-100">{actionError}</AlertDescription>
            </Alert>
          )}

          {order.status === 'PAID' && (
            <DeliveryAccessCard
              order={order}
              paidAt={succeededPayment?.paidAt}
              onDownloaded={() => reload(true)}
            />
          )}

          {(order.status === 'AWAITING_PAYMENT' || order.status === 'PENDING') &&
            latestPayment &&
            (latestPayment.method === 'PIX' && isPixPayload(latestPayment.paymentPayload) ? (
              <PixPaymentPanel
                payload={latestPayment.paymentPayload}
                onGenerateNewCharge={
                  latestPayment.gateway === 'simulated-gateway'
                    ? () =>
                        void handleSimulate(
                          latestPayment.id,
                          'failed',
                          'Cobrança Pix expirada',
                        )
                    : () => void reload(true)
                }
                regenerating={simulatingOutcome === 'failed'}
                footer={cancelControl}
              />
            ) : (
              <Card>
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <CreditCard className="w-5 h-5 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                    <div className="space-y-1">
                      <h2 className="text-base font-semibold text-foreground">
                        Pagamento com cartão em análise
                      </h2>
                      {isCardPayload(latestPayment.paymentPayload) &&
                        latestPayment.paymentPayload.card && (
                          <p className="text-sm text-muted-foreground tabular-nums">
                            {formatCardBrand(latestPayment.paymentPayload.card.brand)} final{' '}
                            {latestPayment.paymentPayload.card.last4} ·{' '}
                            {latestPayment.paymentPayload.card.holderName}
                          </p>
                        )}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isCardPayload(latestPayment.paymentPayload) &&
                    latestPayment.paymentPayload.instructions
                      ? latestPayment.paymentPayload.instructions
                      : 'Aguardando confirmação da operadora de pagamento.'}
                  </p>

                  {cancelControl && (
                    <>
                      <Separator />
                      <div>{cancelControl}</div>
                    </>
                  )}
                </CardContent>
              </Card>
            ))}

          {showSimulator && latestPayment && (
            <WebhookSimulatorCard
              busyOutcome={simulatingOutcome}
              onSimulate={(outcome) => void handleSimulate(latestPayment.id, outcome)}
            />
          )}

          {(order.status === 'FAILED' || (order.status === 'PENDING' && !latestPayment)) && (
            <RetryPaymentCard
              orderCode={order.code}
              amountCents={order.amountCents}
              isFailed={order.status === 'FAILED'}
              failureReason={latestPayment?.failureReason}
              submitting={retryingPayment}
              onSubmit={handleRetryPayment}
              cancelAction={cancelControl}
            />
          )}

          {order.status === 'CANCELED' && (
            <EmptyState
              title="Pedido cancelado"
              description="Este pedido foi encerrado e não aceita novas cobranças. Se quiser adquirir o material, inicie uma nova compra no catálogo."
              action={
                <Button asChild>
                  <Link to="/">Voltar ao catálogo</Link>
                </Button>
              }
            />
          )}

          {order.events && order.events.length > 0 && <OrderTimeline events={order.events} />}

          <PaymentAttemptsList payments={order.payments} />
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <OrderSummaryCard
            product={order.product}
            amountCents={order.amountCents}
            linkToProduct
            footer={
              <div className="space-y-3">
                <Separator />
                <dl className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between gap-2">
                    <dt>Comprador</dt>
                    <dd className="font-medium text-foreground text-right">{order.customerName}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt>E-mail</dt>
                    <dd className="text-right truncate max-w-[180px]">{order.customerEmail}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt>CPF</dt>
                    <dd className="font-mono tabular-nums">{order.customerDocument}</dd>
                  </div>
                  {order.affiliate && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
                      <dt>Indicado por</dt>
                      <dd className="text-right font-medium text-foreground">
                        {order.affiliate.name}{' '}
                        <span className="font-mono text-muted-foreground">
                          ({order.affiliate.code})
                        </span>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            }
          />
        </aside>
      </div>
    </div>
  );
}
