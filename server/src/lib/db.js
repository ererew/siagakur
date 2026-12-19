import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

if (!env.databaseUrl) {
  console.warn('[SiagaKur] Warning: DATABASE_URL is not set.');
}

const useSsl =
  env.nodeEnv === 'production' ||
  Boolean(
    env.databaseUrl &&
      /(sslmode=require|\.neon\.tech|\.render\.com|\.railway\.app)/i.test(env.databaseUrl)
  );

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('[SiagaKur DB] Idle client error:', err.message);
});

export async function query(text, params = []) {
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
