import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const RATE_LIMIT_BODY = {
  error: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Muitas requisições em um curto período. Tente novamente em instantes.',
  },
};

function createRateLimiter(maxRequestsPerMinute: number) {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: maxRequestsPerMinute,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    handler: (_req, res) => {
      res.status(429).json(RATE_LIMIT_BODY);
    },
  });
}

export const apiRateLimiter = createRateLimiter(120);
export const sensitiveRateLimiter = createRateLimiter(30);
export const authRateLimiter = createRateLimiter(20);
