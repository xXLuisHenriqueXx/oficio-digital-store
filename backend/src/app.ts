import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { AppError } from './errors/AppError';
import { errorHandler } from './middlewares/errorHandler';
import { apiRateLimiter } from './middlewares/rateLimit';
import { httpLogger, requestIdMiddleware } from './middlewares/requestId';
import { routes } from './routes';

const app = express();

app.use(requestIdMiddleware);
app.use(httpLogger);
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGINS }));
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = buf;
    },
  }),
);

app.use('/api', apiRateLimiter);
app.use(routes);

app.use((_req, _res, next) => {
  next(new AppError('Rota não encontrada.', 404, 'ROUTE_NOT_FOUND'));
});

app.use(errorHandler);

export { app };
