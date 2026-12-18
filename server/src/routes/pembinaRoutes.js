import { Router } from 'express';
import { requireRole } from '../lib/authMiddleware.js';
import {
  getPembinaActivities,
  getPembinaAggregate,
  getPembinaPriorities,
} from '../services/pembinaService.js';

const router = Router();

router.get(
  '/aggregate',
  requireRole('PEMBINA_UMKM', 'BANK_ANALYST', 'SUPER_ADMIN'),
  async (_req, res, next) => {
    try {
      const data = await getPembinaAggregate();
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/priorities',
  requireRole('PEMBINA_UMKM', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const district = req.query.district ? String(req.query.district) : '';
      const grade = req.query.grade ? String(req.query.grade) : '';
      const data = await getPembinaPriorities({ district, grade });
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/activities',
  requireRole('PEMBINA_UMKM', 'SUPER_ADMIN'),
  async (_req, res, next) => {
    try {
      const data = await getPembinaActivities();
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
