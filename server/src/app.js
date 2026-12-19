import express from 'express';
import cors from 'cors';
import { attachOptionalUser } from './lib/authMiddleware.js';
import { env } from './lib/env.js';
import { AppError, errorHandler } from './lib/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import agentRoutes from './routes/agentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bankRoutes from './routes/bankRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import pembinaRoutes from './routes/pembinaRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import umkmRoutes from './routes/umkmRoutes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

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
  app.use(attachOptionalUser);

  app.use('/api/health', healthRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/umkm', umkmRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/agent', agentRoutes);
  app.use('/api/pembina', pembinaRoutes);
  app.use('/api/bank', bankRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((req, _res, next) => {
    next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
  });

  app.use(errorHandler);

  return app;
}
