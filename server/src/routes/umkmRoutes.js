import { Router } from 'express';
import { AppError } from '../lib/errorHandler.js';
import { getUmkmSummary } from '../services/umkmService.js';

const router = Router();

router.get('/:id/summary', async (req, res, next) => {
  try {
    const umkmId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('ID UMKM tidak valid.', 400);
    }

    const plafon = req.query.plafon ? Number(req.query.plafon) : null;
    const tenor = req.query.tenor ? Number.parseInt(String(req.query.tenor), 10) : null;

    if (plafon !== null && (!Number.isFinite(plafon) || plafon <= 0)) {
      throw new AppError('Parameter plafon harus angka positif.', 400);
    }
    if (tenor !== null && (!Number.isInteger(tenor) || tenor < 6 || tenor > 60)) {
      throw new AppError('Parameter tenor harus antara 6 sampai 60 bulan.', 400);
    }

    const summary = await getUmkmSummary(umkmId, plafon, tenor);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

export default router;
