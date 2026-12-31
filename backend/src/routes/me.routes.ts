import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth';

const meRoutes = Router();

meRoutes.get('/orders', requireAuth, authController.listMyOrders);

export { meRoutes };
