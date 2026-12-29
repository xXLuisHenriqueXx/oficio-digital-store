import { prisma } from '../config/prisma';
import { AppError } from '../errors/AppError';

export async function listActiveProducts() {
  return prisma.product.findMany({
    where: { active: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      active: true,
    },
  });

  if (!product) {
    throw new AppError('Produto não encontrado.', 404, 'PRODUCT_NOT_FOUND');
  }

  return product;
}
