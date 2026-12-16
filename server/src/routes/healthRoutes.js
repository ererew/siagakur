import { Router } from 'express';
import { query } from '../lib/db.js';
import { env } from '../lib/env.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const dbRes = await query('SELECT NOW() AS server_time');
    res.json({
      status: 'ok',
      db: 'connected',
      server_time: dbRes.rows[0].server_time,
      groq_configured: Boolean(env.groqApiKey),
      groq_model: env.groqModel,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
