import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { isValidCpf } from '../domain/cpf';
import { AppError } from '../errors/AppError';
import * as orderService from '../services/order.service';
import * as paymentService from '../services/payment.service';

const createOrderSchema = z.object({
  productSlug: z.string().trim().min(1, 'productSlug é obrigatório.'),
  customerName: z.string().trim().min(2, 'Nome inválido.').max(120),
  customerEmail: z.string().trim().email('E-mail inválido.'),
  customerDocument: z.string().trim().refine(isValidCpf, 'CPF inválido.'),
  customerPhone: z
    .string()
    .trim()
    .refine(
      (value) => /^\d{10,11}$/.test(value.replace(/\D/g, '')),
      'Telefone deve conter 10 ou 11 dígitos.',
    ),
  affiliateCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,24}$/, 'Código de afiliado inválido.')
    .optional(),
});

const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['PENDING', 'AWAITING_PAYMENT', 'PAID', 'FAILED', 'CANCELED']).optional(),
  email: z.string().trim().email('E-mail inválido.').optional(),
});

const orderCodeParamsSchema = z.object({
  code: z.string().trim().min(1, 'Código do pedido inválido.'),
});

const cardSchema = z.object({
  holderName: z.string().trim().min(2, 'Nome do titular inválido.').max(120),
  last4: z.string().trim().regex(/^\d{4}$/, 'last4 deve conter exatamente 4 dígitos.'),
  brand: z.string().trim().min(2, 'Bandeira inválida.').max(30),
  simulateOutcome: z.enum(['approve', 'decline', 'pending']).optional(),
});

const payOrderBodySchema = z.discriminatedUnion('method', [
  z.object({
    method: z.literal('PIX'),
  }),
  z.object({
    method: z.literal('CARD'),
    card: cardSchema,
  }),
]);

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = createOrderSchema.parse(req.body);
    const order = await orderService.createOrder({
      ...body,
      userId: req.user?.sub,
    });
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
}

export async function listOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = listOrdersQuerySchema.parse(req.query);
    const result = await orderService.listOrders(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOrderByCode(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { code } = orderCodeParamsSchema.parse(req.params);
    const order = await orderService.getOrderByCode(code);
    res.json(order);
  } catch (err) {
    next(err);
  }
}

export async function payOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const idempotencyKey = req.header('idempotency-key')?.trim();

    if (!idempotencyKey) {
      throw new AppError(
        'Header Idempotency-Key é obrigatório.',
        400,
        'MISSING_IDEMPOTENCY_KEY',
      );
    }

    const { code } = orderCodeParamsSchema.parse(req.params);
    const body = payOrderBodySchema.parse(req.body);

    const result = await paymentService.payOrder({
      orderCode: code,
      idempotencyKey,
      method: body.method,
      card: body.method === 'CARD' ? body.card : undefined,
    });

    res.status(result.reused ? 200 : 201).json({
      order: result.order,
      payment: result.payment,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { code } = orderCodeParamsSchema.parse(req.params);
    const order = await orderService.cancelOrder(code);
    res.json(order);
  } catch (err) {
    next(err);
  }
}

export async function downloadOrderDelivery(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { code } = orderCodeParamsSchema.parse(req.params);
    const headerToken = req.header('x-delivery-token')?.trim();
    const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';

    const token = headerToken || queryToken;
    const via: 'header' | 'query' = headerToken ? 'header' : 'query';

    const file = await orderService.getOrderDeliveryFile({ code, token, via });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.status(200).send(file.content);
  } catch (err) {
    next(err);
  }
}
