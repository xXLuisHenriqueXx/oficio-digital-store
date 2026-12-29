import { Router } from 'express';
import * as orderController from '../controllers/order.controller';

const orderRoutes = Router();

orderRoutes.post('/', orderController.createOrder);
orderRoutes.get('/', orderController.listOrders);
orderRoutes.get('/:code', orderController.getOrderByCode);
orderRoutes.post('/:code/pay', orderController.payOrder);
orderRoutes.post('/:code/cancel', orderController.cancelOrder);

export { orderRoutes };
