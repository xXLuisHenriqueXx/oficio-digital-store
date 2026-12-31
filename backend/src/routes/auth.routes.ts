import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth';
import { authRateLimiter } from '../middlewares/rateLimit';

const authRoutes = Router();

authRoutes.post('/register', authRateLimiter, authController.register);
authRoutes.post('/login', authRateLimiter, authController.login);
authRoutes.get('/me', requireAuth, authController.me);

export { authRoutes };
