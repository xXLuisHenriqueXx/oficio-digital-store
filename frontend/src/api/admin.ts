import { apiRequest } from './client';
import type { Product } from './endpoints';

export interface AdminMetrics {
  summary: {
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    failedOrders: number;
    canceledOrders: number;
    confirmedRevenueCents: number;
    averageTicketCents: number;
    conversionRate: number;
    totalAffiliatesCommissionCents: number;
  };
  byPaymentMethod: {
    PIX: { count: number; revenueCents: number };
    CARD: { count: number; revenueCents: number };
  };
  topProducts: Array<{
    productId: string;
    slug: string;
    title: string;
    paidOrdersCount: number;
    confirmedRevenueCents: number;
  }>;
}

export interface AdminProduct extends Product {
  paidOrdersCount: number;
  confirmedRevenueCents: number;
}

export interface CreateAdminProductInput {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  creatorName: string;
  format: string;
  priceCents: number;
  coverColor: string;
  active: boolean;
}

export type UpdateAdminProductInput = Partial<CreateAdminProductInput>;

export interface AdminAffiliate {
  id: string;
  code: string;
  name: string;
  email: string;
  commissionBps: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  confirmedOrdersCount: number;
  confirmedSalesCents: number;
  totalCommissionCents: number;
}

export interface CreateAdminAffiliateInput {
  code: string;
  name: string;
  email: string;
  commissionBps: number;
  active: boolean;
}

export interface UpdateAdminAffiliateInput {
  name?: string;
  commissionBps?: number;
  active?: boolean;
}

export function getAdminMetrics(signal?: AbortSignal): Promise<AdminMetrics> {
  return apiRequest<AdminMetrics>('/api/admin/metrics', { signal });
}

export function getAdminProducts(signal?: AbortSignal): Promise<AdminProduct[]> {
  return apiRequest<AdminProduct[]>('/api/admin/products', { signal });
}

export function createAdminProduct(input: CreateAdminProductInput): Promise<Product> {
  return apiRequest<Product>('/api/admin/products', {
    method: 'POST',
    body: input,
  });
}

export function updateAdminProduct(
  id: string,
  input: UpdateAdminProductInput,
): Promise<Product> {
  return apiRequest<Product>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  });
}

export function getAdminAffiliates(signal?: AbortSignal): Promise<AdminAffiliate[]> {
  return apiRequest<AdminAffiliate[]>('/api/admin/affiliates', { signal });
}

export function createAdminAffiliate(input: CreateAdminAffiliateInput): Promise<AdminAffiliate> {
  return apiRequest<AdminAffiliate>('/api/admin/affiliates', {
    method: 'POST',
    body: input,
  });
}

export function updateAdminAffiliate(
  id: string,
  input: UpdateAdminAffiliateInput,
): Promise<AdminAffiliate> {
  return apiRequest<AdminAffiliate>(`/api/admin/affiliates/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  });
}
