import type { OrderStatus } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { maskCpf, sanitizeCpf } from '../domain/cpf';
import { generateOrderCode } from '../domain/orderCode';
import { assertOrderTransition } from '../domain/orderStateMachine';
import { safeCompareTokens } from '../domain/tokens';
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

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export interface CreateOrderInput {
  productSlug: string;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  affiliateCode?: string;
  userId?: string;
}

export interface ListOrdersQuery {
  page: number;
  limit: number;
  status?: OrderStatus;
  email?: string;
  userId?: string;
}

export interface OrderDeliveryInput {
  code: string;
  token: string;
  via: 'header' | 'query';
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

  let affiliate: { id: string; code: string } | null = null;
  const rawAffiliateCode = input.affiliateCode?.trim();
  if (rawAffiliateCode) {
    const normalizedCode = rawAffiliateCode.toUpperCase();
    affiliate = await prisma.affiliate.findFirst({
      where: { code: normalizedCode, active: true },
      select: { id: true, code: true },
    });

    if (!affiliate) {
      throw new AppError('Código de afiliado inválido ou inativo.', 400, 'INVALID_AFFILIATE_CODE');
    }
  }

  const code = await generateUniqueOrderCode();
  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        code,
        productId: product.id,
        customerName: input.customerName,
        customerEmail: input.customerEmail.toLowerCase(),
        customerDocument: sanitizeCpf(input.customerDocument),
        customerPhone: input.customerPhone.replace(/\D/g, ''),
        affiliateCode: affiliate?.code ?? null,
        affiliateId: affiliate?.id ?? null,
        userId: input.userId ?? null,
        amountCents: product.priceCents,
        status: 'PENDING',
      },
      include: {
        product: { select: PRODUCT_SUMMARY_SELECT },
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: created.id,
        type: 'ORDER_CREATED',
        metadata: {
          productSlug: product.slug,
          amountCents: product.priceCents,
          ...(affiliate ? { affiliateCode: affiliate.code } : {}),
        },
      },
    });

    return created;
  });

  return toPublicOrder(order);
}

export async function listOrders(query: ListOrdersQuery) {
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.userId ? { userId: query.userId } : {}),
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
      affiliate: { select: { code: true, name: true } },
      payments: {
        orderBy: { createdAt: 'desc' },
      },
      events: {
        orderBy: { createdAt: 'asc' },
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
          downloadUrl: `/api/orders/${order.code}/delivery`,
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

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: 'ORDER_CANCELED',
        metadata: { source: 'customer' },
      },
    });

    return toPublicOrder(updatedOrder);
  });
}

export async function getOrderDeliveryFile(input: OrderDeliveryInput) {
  const order = await prisma.order.findUnique({
    where: { code: input.code },
    include: {
      product: { select: PRODUCT_SUMMARY_SELECT },
      payments: {
        where: { status: 'SUCCEEDED' },
        orderBy: { paidAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!order) {
    throw new AppError('Pedido não encontrado.', 404, 'ORDER_NOT_FOUND');
  }

  if (
    order.status !== 'PAID' ||
    !order.deliveryToken ||
    !safeCompareTokens(order.deliveryToken, input.token)
  ) {
    throw new AppError('Acesso à entrega negado.', 403, 'DELIVERY_ACCESS_DENIED');
  }

  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      type: 'DELIVERY_ACCESSED',
      metadata: { via: input.via },
    },
  });

  const paidAt = order.payments[0]?.paidAt ?? order.updatedAt;
  const lines = [
    'OFÍCIO DIGITAL — COMPROVANTE E ACESSO DIGITAL',
    '=============================================',
    '',
    `Pedido: ${order.code}`,
    `Produto: ${order.product.title}`,
    `Produtor: ${order.product.creatorName}`,
    `Formato: ${order.product.format}`,
    `Valor pago: ${brlFormatter.format(order.amountCents / 100)}`,
    `Confirmado em: ${paidAt.toISOString()}`,
    `Comprador: ${order.customerName} (${order.customerEmail})`,
    '',
    `Token de acesso: ${order.deliveryToken}`,
    '',
    'Instruções de acesso (ambiente simulado):',
    'Guarde este comprovante. Em produção, este endpoint entregaria o arquivo digital assinado ou link temporário de download.',
    '',
  ];

  return {
    filename: `acesso-${order.code}.txt`,
    content: lines.join('\n'),
  };
}
