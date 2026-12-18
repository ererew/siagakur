import { Router } from 'express';
import { requireRole } from '../lib/authMiddleware.js';
import { AppError } from '../lib/errorHandler.js';
import {
  listConsentedBankSubmissions,
  submitBankReview,
} from '../services/bankService.js';

const router = Router();

router.use(requireRole('BANK_ANALYST', 'SUPER_ADMIN'));

router.get('/submissions', async (_req, res, next) => {
  try {
    const data = await listConsentedBankSubmissions();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.patch('/submissions/:umkmId/review', async (req, res, next) => {
  try {
    const umkmId = Number.parseInt(req.params.umkmId, 10);
    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('ID UMKM tidak valid.', 400);
    }
    const review = await submitBankReview(umkmId, req.body || {}, req.user);
    res.json({ review });
  } catch (err) {
    next(err);
  }
});

export default router;
