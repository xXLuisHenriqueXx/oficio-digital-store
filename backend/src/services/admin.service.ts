import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { calculateAverageTicketCents, calculateConversionRate } from '../domain/metrics';
import { AppError } from '../errors/AppError';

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

async function getPaidStatsByProduct() {
  const rows = await prisma.order.groupBy({
    by: ['productId'],
    where: { status: 'PAID' },
    _count: { _all: true },
    _sum: { amountCents: true },
  });

  return new Map(
    rows.map((row) => [
      row.productId,
      {
        paidOrdersCount: row._count._all,
        confirmedRevenueCents: row._sum.amountCents ?? 0,
      },
    ]),
  );
}

export async function listAdminProducts() {
  const [products, statsMap] = await Promise.all([
    prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    getPaidStatsByProduct(),
  ]);

  return products.map((product) => {
    const stats = statsMap.get(product.id);
    return {
      ...product,
      paidOrdersCount: stats?.paidOrdersCount ?? 0,
      confirmedRevenueCents: stats?.confirmedRevenueCents ?? 0,
    };
  });
}

export async function createAdminProduct(input: CreateAdminProductInput) {
  try {
    return await prisma.product.create({
      data: input,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('Já existe um produto com este slug.', 409, 'PRODUCT_SLUG_ALREADY_EXISTS');
    }
    throw err;
  }
}

export async function updateAdminProduct(id: string, input: UpdateAdminProductInput) {
  try {
    return await prisma.product.update({
      where: { id },
      data: input,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2025') {
        throw new AppError('Produto não encontrado.', 404, 'PRODUCT_NOT_FOUND');
      }
      if (err.code === 'P2002') {
        throw new AppError(
          'Já existe um produto com este slug.',
          409,
          'PRODUCT_SLUG_ALREADY_EXISTS',
        );
      }
    }
    throw err;
  }
}

export async function getAdminMetrics() {
  const [ordersByStatus, commissionsAgg, succeededPayments, productStatsMap, products] =
    await Promise.all([
      prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { amountCents: true },
      }),
      prisma.affiliateCommission.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { amountCents: true },
      }),
      prisma.payment.findMany({
        where: {
          status: 'SUCCEEDED',
          order: { status: 'PAID' },
        },
        select: {
          method: true,
          order: {
            select: { amountCents: true },
          },
        },
      }),
      getPaidStatsByProduct(),
      prisma.product.findMany({
        select: { id: true, slug: true, title: true },
      }),
    ]);

  let totalOrders = 0;
  let paidOrders = 0;
  let pendingOrders = 0;
  let failedOrders = 0;
  let canceledOrders = 0;
  let confirmedRevenueCents = 0;

  for (const row of ordersByStatus) {
    totalOrders += row._count._all;
    if (row.status === 'PAID') {
      paidOrders = row._count._all;
      confirmedRevenueCents = row._sum.amountCents ?? 0;
    } else if (row.status === 'PENDING' || row.status === 'AWAITING_PAYMENT') {
      pendingOrders += row._count._all;
    } else if (row.status === 'FAILED') {
      failedOrders = row._count._all;
    } else if (row.status === 'CANCELED') {
      canceledOrders = row._count._all;
    }
  }

  const byPaymentMethod = {
    PIX: { count: 0, revenueCents: 0 },
    CARD: { count: 0, revenueCents: 0 },
  };

  for (const payment of succeededPayments) {
    byPaymentMethod[payment.method].count += 1;
    byPaymentMethod[payment.method].revenueCents += payment.order.amountCents;
  }

  const topProducts = products
    .map((product) => {
      const stats = productStatsMap.get(product.id);
      return {
        productId: product.id,
        slug: product.slug,
        title: product.title,
        paidOrdersCount: stats?.paidOrdersCount ?? 0,
        confirmedRevenueCents: stats?.confirmedRevenueCents ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.confirmedRevenueCents - a.confirmedRevenueCents ||
        b.paidOrdersCount - a.paidOrdersCount,
    );

  return {
    summary: {
      totalOrders,
      paidOrders,
      pendingOrders,
      failedOrders,
      canceledOrders,
      confirmedRevenueCents,
      averageTicketCents: calculateAverageTicketCents(confirmedRevenueCents, paidOrders),
      conversionRate: calculateConversionRate(paidOrders, totalOrders),
      totalAffiliatesCommissionCents: commissionsAgg._sum.amountCents ?? 0,
    },
    byPaymentMethod,
    topProducts,
  };
}

export async function listAdminAffiliates() {
  const [affiliates, confirmedCommissions] = await Promise.all([
    prisma.affiliate.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.affiliateCommission.findMany({
      where: { status: 'CONFIRMED' },
      select: {
        affiliateId: true,
        amountCents: true,
        order: {
          select: { amountCents: true },
        },
      },
    }),
  ]);

  const metricsMap = new Map<
    string,
    { confirmedOrdersCount: number; confirmedSalesCents: number; totalCommissionCents: number }
  >();

  for (const commission of confirmedCommissions) {
    const current = metricsMap.get(commission.affiliateId) ?? {
      confirmedOrdersCount: 0,
      confirmedSalesCents: 0,
      totalCommissionCents: 0,
    };
    current.confirmedOrdersCount += 1;
    current.confirmedSalesCents += commission.order.amountCents;
    current.totalCommissionCents += commission.amountCents;
    metricsMap.set(commission.affiliateId, current);
  }

  return affiliates.map((affiliate) => {
    const metrics = metricsMap.get(affiliate.id);
    return {
      ...affiliate,
      confirmedOrdersCount: metrics?.confirmedOrdersCount ?? 0,
      confirmedSalesCents: metrics?.confirmedSalesCents ?? 0,
      totalCommissionCents: metrics?.totalCommissionCents ?? 0,
    };
  });
}

export async function createAdminAffiliate(input: CreateAdminAffiliateInput) {
  try {
    return await prisma.affiliate.create({
      data: input,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(
        'Já existe um afiliado com este código ou e-mail.',
        409,
        'AFFILIATE_ALREADY_EXISTS',
      );
    }
    throw err;
  }
}

export async function updateAdminAffiliate(id: string, input: UpdateAdminAffiliateInput) {
  try {
    return await prisma.affiliate.update({
      where: { id },
      data: input,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      throw new AppError('Afiliado não encontrado.', 404, 'AFFILIATE_NOT_FOUND');
    }
    throw err;
  }
}
