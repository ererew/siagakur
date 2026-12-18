import { Router } from 'express';
import { AppError } from '../lib/errorHandler.js';
import { parseTransactionWithAI } from '../agent/groqClient.js';
import { logAiInvocation, logUserActivity } from '../services/telemetryService.js';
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
    logAiInvocation({
      featureKey: 'parse_transaction',
      source: parsed.source,
      fallbackReason: parsed.fallback_reason,
      latencyMs: parsed.latency_ms,
    });
    res.json({ parsed });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const created = await createTransaction(req.body || {});
    logUserActivity({
      userId: req.user?.id || null,
      actorName: req.user?.organization_name || req.user?.full_name || `UMKM #${created.umkm_id}`,
      actorRole: req.user?.role || 'UMKM_OWNER',
      actionType: 'CREATE_TRANSACTION',
      actionDetail: `Menyimpan transaksi ${created.tx_type} (${created.category})`,
    });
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
    logUserActivity({
      userId: req.user?.id || null,
      actorName: req.user?.organization_name || req.user?.full_name || `UMKM #${updated.umkm_id}`,
      actorRole: req.user?.role || 'UMKM_OWNER',
      actionType: 'VERIFY_TRANSACTION',
      actionDetail: `Memverifikasi transaksi #${updated.id} sebagai ${updated.tx_type}`,
    });
    res.json({ transaction: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
