import { logSystemError } from '../services/telemetryService.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    err instanceof AppError
      ? err.message
      : process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message || 'Internal server error';

  const details = err instanceof AppError ? err.details : null;

  if (statusCode >= 500) {
    console.error('[SiagaKur Error]', err);
    logSystemError({
      routePath: `${req.method} ${req.originalUrl}`,
      statusCode,
      errorMessage: err.message || message,
    });
  }

  return res.status(statusCode).json({
    error: {
      message,
      ...(details ? { details } : {}),
    },
  });
}
