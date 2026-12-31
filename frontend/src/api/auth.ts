import { apiRequest } from './client';
import type { OrderListResponse, OrderStatus } from './endpoints';

export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export function login(input: LoginInput): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: input,
    skipAuth: true,
  });
}

export function register(input: RegisterInput): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: input,
    skipAuth: true,
  });
}

export function getMe(signal?: AbortSignal): Promise<AuthUser> {
  return apiRequest<AuthUser>('/api/auth/me', { signal });
}

export function getMyOrders(
  params: {
    page?: number;
    limit?: number;
    status?: OrderStatus;
  },
  signal?: AbortSignal,
): Promise<OrderListResponse> {
  const search = new URLSearchParams();

  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  if (params.status) search.set('status', params.status);

  const query = search.toString();
  return apiRequest<OrderListResponse>(`/api/me/orders${query ? `?${query}` : ''}`, { signal });
}
