import { apiDownloadFile, apiRequest } from './client';

export type OrderStatus = 'PENDING' | 'AWAITING_PAYMENT' | 'PAID' | 'FAILED' | 'CANCELED';
export type PaymentMethod = 'PIX' | 'CARD';
export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'CANCELED';
export type CardSimulateOutcome = 'approve' | 'decline' | 'pending';
export type WebhookSimulateOutcome = 'succeeded' | 'failed' | 'canceled';

export type OrderEventType =
  | 'ORDER_CREATED'
  | 'PAYMENT_INITIATED'
  | 'WEBHOOK_RECEIVED'
  | 'PAYMENT_SUCCEEDED'
  | 'PAYMENT_FAILED'
  | 'ORDER_CANCELED'
  | 'DELIVERY_ACCESSED';

export interface ProductSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  creatorName: string;
  format: string;
  priceCents: number;
  coverColor: string;
}

export interface Product extends ProductSummary {
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PixPaymentPayload {
  sandbox?: boolean;
  pixCopyPaste: string;
  expiresAt: string;
  instructions?: string;
}

export interface CardPaymentPayload {
  sandbox?: boolean;
  card?: {
    holderName: string;
    last4: string;
    brand: string;
  };
  simulatedOutcome?: CardSimulateOutcome;
  instructions?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  gateway: string;
  externalId: string | null;
  method: PaymentMethod;
  status: PaymentStatus;
  idempotencyKey: string;
  paymentPayload: PixPaymentPayload | CardPaymentPayload | Record<string, unknown> | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  type: OrderEventType;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface OrderAffiliate {
  code: string;
  name: string;
}

export interface Order {
  id: string;
  code: string;
  productId: string;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  affiliateCode: string | null;
  amountCents: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  product: ProductSummary;
}

export interface OrderDelivery {
  deliveryToken: string;
  accessUrl: string;
  downloadUrl?: string;
  instructions: string;
}

export interface OrderDetail extends Order {
  payments: Payment[];
  events?: OrderEvent[];
  affiliate?: OrderAffiliate | null;
  delivery: OrderDelivery | null;
}

export interface OrderListResponse {
  data: Order[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateOrderInput {
  productSlug: string;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  affiliateCode?: string;
}

export type PayOrderInput =
  | {
      method: 'PIX';
    }
  | {
      method: 'CARD';
      card: {
        holderName: string;
        last4: string;
        brand: string;
        simulateOutcome?: CardSimulateOutcome;
      };
    };

export interface PayOrderResponse {
  order: Omit<Order, 'product'>;
  payment: Payment;
}

export interface SimulatePaymentEventResponse {
  received: boolean;
  duplicated: boolean;
  eventId: string;
}

export function listProducts(signal?: AbortSignal): Promise<Product[]> {
  return apiRequest<Product[]>('/api/products', { signal });
}

export function getProductBySlug(slug: string, signal?: AbortSignal): Promise<Product> {
  return apiRequest<Product>(`/api/products/${encodeURIComponent(slug)}`, { signal });
}

export function createOrder(input: CreateOrderInput): Promise<Order> {
  return apiRequest<Order>('/api/orders', {
    method: 'POST',
    body: input,
  });
}

export function listOrders(
  params: {
    page?: number;
    limit?: number;
    status?: OrderStatus;
    email?: string;
  },
  signal?: AbortSignal,
): Promise<OrderListResponse> {
  const search = new URLSearchParams();

  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  if (params.status) search.set('status', params.status);
  if (params.email?.trim()) search.set('email', params.email.trim());

  const query = search.toString();
  return apiRequest<OrderListResponse>(`/api/orders${query ? `?${query}` : ''}`, { signal });
}

export function getOrderByCode(code: string, signal?: AbortSignal): Promise<OrderDetail> {
  return apiRequest<OrderDetail>(`/api/orders/${encodeURIComponent(code.trim().toUpperCase())}`, {
    signal,
  });
}

export function payOrder(
  code: string,
  input: PayOrderInput,
  idempotencyKey: string,
): Promise<PayOrderResponse> {
  return apiRequest<PayOrderResponse>(`/api/orders/${encodeURIComponent(code)}/pay`, {
    method: 'POST',
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    body: input,
  });
}

export function cancelOrder(code: string): Promise<Order> {
  return apiRequest<Order>(`/api/orders/${encodeURIComponent(code)}/cancel`, {
    method: 'POST',
  });
}

export function simulatePaymentEvent(
  paymentId: string,
  input: { outcome: WebhookSimulateOutcome; failureReason?: string },
): Promise<SimulatePaymentEventResponse> {
  return apiRequest<SimulatePaymentEventResponse>(
    `/api/payments/${encodeURIComponent(paymentId)}/simulate-event`,
    {
      method: 'POST',
      body: input,
    },
  );
}

export function downloadOrderDelivery(
  code: string,
  deliveryToken: string,
): Promise<{ blob: Blob; filename: string }> {
  return apiDownloadFile(
    `/api/orders/${encodeURIComponent(code)}/delivery`,
    { 'x-delivery-token': deliveryToken },
    `acesso-${code}.txt`,
  );
}
