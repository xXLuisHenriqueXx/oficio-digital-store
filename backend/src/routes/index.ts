import { Router, type NextFunction, type Request, type Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from '../docs/openapi';
import { adminRoutes } from './admin.routes';
import { authRoutes } from './auth.routes';
import { meRoutes } from './me.routes';
import { orderRoutes } from './order.routes';
import { paymentRoutes } from './payment.routes';
import { productRoutes } from './product.routes';
import { webhookRoutes } from './webhook.routes';

const routes = Router();

routes.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

routes.get('/api/docs.json', (_req, res) => {
  res.json(openApiSpec);
});

routes.use(
  '/api/docs',
  (_req: Request, res: Response, next: NextFunction) => {
    res.removeHeader('Content-Security-Policy');
    next();
  },
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec),
);

routes.use('/api/auth', authRoutes);
routes.use('/api/me', meRoutes);
routes.use('/api/admin', adminRoutes);
routes.use('/api/products', productRoutes);
routes.use('/api/orders', orderRoutes);
routes.use('/api/payments', paymentRoutes);
routes.use('/api/webhooks', webhookRoutes);

export { routes };
