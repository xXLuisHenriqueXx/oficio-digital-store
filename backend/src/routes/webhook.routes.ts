import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller';

const webhookRoutes = Router();

webhookRoutes.post('/payments', webhookController.handlePaymentWebhook);

export { webhookRoutes };
