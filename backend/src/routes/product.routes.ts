import { Router } from 'express';
import * as productController from '../controllers/product.controller';

const productRoutes = Router();

productRoutes.get('/', productController.listProducts);
productRoutes.get('/:slug', productController.getProductBySlug);

export { productRoutes };
