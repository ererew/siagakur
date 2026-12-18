import { Router } from 'express';
import { query } from '../lib/db.js';

const router = Router();

router.get('/stats', async (_req, res, next) => {
  try {
    const result = await query('SELECT fn_pembina_aggregate_stats() AS stats');
    const stats = result.rows[0]?.stats || {};
    res.json({
      total_umkm: Number(stats.total_umkm || 0),
      avg_score: Number(stats.avg_score || 0),
      ready_count: Number(stats.ready_count || 0),
      ready_percent: Number(stats.ready_percent || 0),
      approved_dossier_count: Number(stats.approved_dossier_count || 0),
      consented_bank_count: Number(stats.consented_bank_count || 0),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
