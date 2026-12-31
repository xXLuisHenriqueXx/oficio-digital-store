import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { requireAuth, requireRole } from '../middlewares/auth';

const adminRoutes = Router();

adminRoutes.use(requireAuth, requireRole('ADMIN'));

adminRoutes.get('/products', adminController.listProducts);
adminRoutes.post('/products', adminController.createProduct);
adminRoutes.patch('/products/:id', adminController.updateProduct);

adminRoutes.get('/metrics', adminController.getMetrics);

adminRoutes.get('/affiliates', adminController.listAffiliates);
adminRoutes.post('/affiliates', adminController.createAffiliate);
adminRoutes.patch('/affiliates/:id', adminController.updateAffiliate);

export { adminRoutes };
