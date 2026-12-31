import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import * as webhookService from '../services/webhook.service';

const simulateParamsSchema = z.object({
  paymentId: z.string().uuid('paymentId inválido.'),
});

const simulateBodySchema = z.object({
  outcome: z.enum(['succeeded', 'failed', 'canceled']),
  failureReason: z.string().trim().min(1).max(300).optional(),
});

export async function handlePaymentWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signature = req.header('x-webhook-signature')?.trim() ?? '';
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));

    const result = await webhookService.processPaymentWebhook({
      rawBody,
      signature,
      body: req.body,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function simulatePaymentEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { paymentId } = simulateParamsSchema.parse(req.params);
    const body = simulateBodySchema.parse(req.body);

    const result = await webhookService.simulatePaymentEvent({
      paymentId,
      outcome: body.outcome,
      failureReason: body.failureReason,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
