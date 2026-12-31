import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import * as adminService from '../services/admin.service';

const uuidParamSchema = z.object({
  id: z.string().uuid('ID inválido.'),
});

const createProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug deve conter apenas letras minúsculas, números e hífens.'),
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().min(2).max(240),
  description: z.string().trim().min(10).max(4000),
  category: z.string().trim().min(2).max(80),
  creatorName: z.string().trim().min(2).max(120),
  format: z.string().trim().min(2).max(120),
  priceCents: z.number().int().positive('priceCents deve ser um inteiro positivo.'),
  coverColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'coverColor deve ser uma cor hex válida (ex: #2F4858).'),
  active: z.boolean().default(true),
});

const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualização.');

const createAffiliateSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .refine(
      (value) => /^[A-Z0-9]{3,20}$/.test(value),
      'Código deve conter de 3 a 20 caracteres alfanuméricos.',
    ),
  name: z.string().trim().min(2).max(120),
  email: z
    .string()
    .trim()
    .email('E-mail inválido.')
    .transform((value) => value.toLowerCase()),
  commissionBps: z
    .number()
    .int()
    .min(100, 'Comissão mínima é 100 bps (1%).')
    .max(5000, 'Comissão máxima é 5000 bps (50%).'),
  active: z.boolean().default(true),
});

const updateAffiliateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    commissionBps: z
      .number()
      .int()
      .min(100, 'Comissão mínima é 100 bps (1%).')
      .max(5000, 'Comissão máxima é 5000 bps (50%).')
      .optional(),
    active: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualização.');

export async function listProducts(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const products = await adminService.listAdminProducts();
    res.json(products);
  } catch (err) {
    next(err);
  }
}

export async function createProduct(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = createProductSchema.parse(req.body);
    const product = await adminService.createAdminProduct(body);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = uuidParamSchema.parse(req.params);
    const body = updateProductSchema.parse(req.body);
    const product = await adminService.updateAdminProduct(id, body);
    res.json(product);
  } catch (err) {
    next(err);
  }
}

export async function getMetrics(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const metrics = await adminService.getAdminMetrics();
    res.json(metrics);
  } catch (err) {
    next(err);
  }
}

export async function listAffiliates(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const affiliates = await adminService.listAdminAffiliates();
    res.json(affiliates);
  } catch (err) {
    next(err);
  }
}

export async function createAffiliate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = createAffiliateSchema.parse(req.body);
    const affiliate = await adminService.createAdminAffiliate(body);
    res.status(201).json(affiliate);
  } catch (err) {
    next(err);
  }
}

export async function updateAffiliate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = uuidParamSchema.parse(req.params);
    const body = updateAffiliateSchema.parse(req.body);
    const affiliate = await adminService.updateAdminAffiliate(id, body);
    res.json(affiliate);
  } catch (err) {
    next(err);
  }
}
