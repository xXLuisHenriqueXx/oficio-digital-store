import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { optionalAuth } from '../middlewares/auth';
import { sensitiveRateLimiter } from '../middlewares/rateLimit';

const orderRoutes = Router();

orderRoutes.post('/', optionalAuth, orderController.createOrder);
orderRoutes.get('/', orderController.listOrders);
orderRoutes.get('/:code', orderController.getOrderByCode);
orderRoutes.get('/:code/delivery', orderController.downloadOrderDelivery);
orderRoutes.post('/:code/pay', sensitiveRateLimiter, orderController.payOrder);
orderRoutes.post('/:code/cancel', orderController.cancelOrder);

export { orderRoutes };
