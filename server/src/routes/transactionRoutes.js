import { Router } from 'express';
import { AppError } from '../lib/errorHandler.js';
import { parseTransactionWithAI } from '../agent/groqClient.js';
import {
  createTransaction,
  listTransactions,
  reclassifyTransaction,
} from '../services/transactionService.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const umkmId = req.query.umkm_id ? Number.parseInt(String(req.query.umkm_id), 10) : 1;
    const onlyFlagged = req.query.flagged === 'true';

    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('Parameter umkm_id tidak valid.', 400);
    }

    const transactions = await listTransactions({ umkmId, onlyFlagged });
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
});

router.post('/parse', async (req, res, next) => {
  try {
    const rawText = req.body?.raw_text;
    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      throw new AppError('Field raw_text wajib diisi.', 400);
    }

    const parsed = await parseTransactionWithAI(rawText);
    res.json({ parsed });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const created = await createTransaction(req.body || {});
    res.status(201).json({ transaction: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID transaksi tidak valid.', 400);
    }

    const updated = await reclassifyTransaction(id, req.body || {});
    res.json({ transaction: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
