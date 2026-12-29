import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import * as productService from '../services/product.service';

const slugParamsSchema = z.object({
  slug: z.string().trim().min(1, 'Slug inválido.'),
});

export async function listProducts(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const products = await productService.listActiveProducts();
    res.json(products);
  } catch (err) {
    next(err);
  }
}

export async function getProductBySlug(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { slug } = slugParamsSchema.parse(req.params);
    const product = await productService.getProductBySlug(slug);
    res.json(product);
  } catch (err) {
    next(err);
  }
}
