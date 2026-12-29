import { Router } from 'express';
import { productRoutes } from './product.routes';

const routes = Router();

routes.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

routes.use('/api/products', productRoutes);

export { routes };
