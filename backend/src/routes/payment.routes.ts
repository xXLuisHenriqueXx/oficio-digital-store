import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller';

const paymentRoutes = Router();

paymentRoutes.post('/:paymentId/simulate-event', webhookController.simulatePaymentEvent);

export { paymentRoutes };
