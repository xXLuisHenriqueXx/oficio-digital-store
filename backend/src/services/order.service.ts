import type { OrderStatus } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { maskCpf, sanitizeCpf } from '../domain/cpf';
import { generateOrderCode } from '../domain/orderCode';
import { assertOrderTransition } from '../domain/orderStateMachine';
import { AppError } from '../errors/AppError';

const PRODUCT_SUMMARY_SELECT = {
  id: true,
  slug: true,
  title: true,
  subtitle: true,
  category: true,
  creatorName: true,
  format: true,
  priceCents: true,
  coverColor: true,
} as const;

export interface CreateOrderInput {
  productSlug: string;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  affiliateCode?: string;
}

export interface ListOrdersQuery {
  page: number;
  limit: number;
  status?: OrderStatus;
  email?: string;
}

export function toPublicOrder<T extends { customerDocument: string; deliveryToken?: string | null }>(
  order: T,
): Omit<T, 'deliveryToken'> {
  const { deliveryToken: _hiddenToken, ...publicOrder } = order;
  return {
    ...publicOrder,
    customerDocument: maskCpf(order.customerDocument),
  };
}

async function generateUniqueOrderCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateOrderCode();
    const existing = await prisma.order.findUnique({
      where: { code },
      select: { id: true },
    });

    if (!existing) {
      return code;
    }
  }

  throw new AppError('Não foi possível gerar um código de pedido único.', 500, 'ORDER_CODE_ERROR');
}

export async function createOrder(input: CreateOrderInput) {
  const product = await prisma.product.findFirst({
    where: {
      slug: input.productSlug,
      active: true,
    },
    select: PRODUCT_SUMMARY_SELECT,
  });

  if (!product) {
    throw new AppError('Produto não encontrado.', 404, 'PRODUCT_NOT_FOUND');
  }

  const code = await generateUniqueOrderCode();
  const order = await prisma.order.create({
    data: {
      code,
      productId: product.id,
      customerName: input.customerName,
      customerEmail: input.customerEmail.toLowerCase(),
      customerDocument: sanitizeCpf(input.customerDocument),
      customerPhone: input.customerPhone.replace(/\D/g, ''),
      affiliateCode: input.affiliateCode ?? null,
      amountCents: product.priceCents,
      status: 'PENDING',
    },
    include: {
      product: { select: PRODUCT_SUMMARY_SELECT },
    },
  });

  return toPublicOrder(order);
}

export async function listOrders(query: ListOrdersQuery) {
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.email
      ? { customerEmail: { equals: query.email.toLowerCase(), mode: 'insensitive' as const } }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      include: {
        product: { select: PRODUCT_SUMMARY_SELECT },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders.map((order) => toPublicOrder(order)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getOrderByCode(code: string) {
  const order = await prisma.order.findUnique({
    where: { code },
    include: {
      product: { select: PRODUCT_SUMMARY_SELECT },
      payments: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!order) {
    throw new AppError('Pedido não encontrado.', 404, 'ORDER_NOT_FOUND');
  }

  const delivery =
    order.status === 'PAID' && order.deliveryToken
      ? {
          deliveryToken: order.deliveryToken,
          accessUrl: `${env.FRONTEND_URL}/acesso/${order.code}?token=${order.deliveryToken}`,
          instructions:
            'Pagamento confirmado. Use o link ou o token acima para acessar o produto digital (ambiente simulado).',
        }
      : null;

  return {
    ...toPublicOrder(order),
    delivery,
  };
}

export async function cancelOrder(code: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { code },
    });

    if (!order) {
      throw new AppError('Pedido não encontrado.', 404, 'ORDER_NOT_FOUND');
    }

    assertOrderTransition(order.status, 'CANCELED');

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: { status: 'CANCELED' },
      include: {
        product: { select: PRODUCT_SUMMARY_SELECT },
      },
    });

    await tx.payment.updateMany({
      where: {
        orderId: order.id,
        status: { in: ['PENDING', 'PROCESSING'] },
      },
      data: { status: 'CANCELED' },
    });

    return toPublicOrder(updatedOrder);
  });
}
