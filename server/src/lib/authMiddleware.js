import { env } from './env.js';
import { AppError } from './errorHandler.js';
import { verifyJwt } from './security.js';

export function attachOptionalUser(req, _res, next) {
  const header = req.headers?.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const payload = verifyJwt(token, env.jwtSecret);
    if (payload && payload.id && payload.role) {
      req.user = {
        id: Number(payload.id),
        email: payload.email,
        full_name: payload.full_name,
        role: payload.role,
        organization_name: payload.organization_name || null,
      };
    }
  }
  next();
}

export function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Sesi login diperlukan. Silakan masuk terlebih dahulu.', 401));
  }
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Sesi login diperlukan. Silakan masuk terlebih dahulu.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Peran akun Anda tidak memiliki akses ke halaman atau endpoint ini.', 403)
      );
    }
    return next();
  };
}
