import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller';
import { sensitiveRateLimiter } from '../middlewares/rateLimit';

const webhookRoutes = Router();

webhookRoutes.post('/payments', sensitiveRateLimiter, webhookController.handlePaymentWebhook);

export { webhookRoutes };
