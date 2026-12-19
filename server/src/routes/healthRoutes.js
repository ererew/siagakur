import { Router } from 'express';
import { getGroqRuntimeStatus } from '../agent/groqClient.js';
import { query } from '../lib/db.js';
import { env } from '../lib/env.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const startedAt = Date.now();
    const dbRes = await query('SELECT NOW() AS server_time');
    const dbLatencyMs = Date.now() - startedAt;
    const groqStatus = getGroqRuntimeStatus();

    res.json({
      status: 'ok',
      db: 'connected',
      db_latency_ms: dbLatencyMs,
      server_time: dbRes.rows[0].server_time,
      groq_configured: Boolean(env.groqApiKey),
      groq_model: env.groqModel,
      ai_status: groqStatus.ai_status,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
