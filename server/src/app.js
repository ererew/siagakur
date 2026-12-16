import express from 'express';
import cors from 'cors';
import { env } from './lib/env.js';
import { AppError, errorHandler } from './lib/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import umkmRoutes from './routes/umkmRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import agentRoutes from './routes/agentRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        const normalized = origin.trim().replace(/\/+$/, '');
        if (env.clientOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json());

  app.use('/api/health', healthRoutes);
  app.use('/api/umkm', umkmRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/agent', agentRoutes);

  app.use((req, res, next) => {
    next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
  });

  app.use(errorHandler);

  return app;
}
