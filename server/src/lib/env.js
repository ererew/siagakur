import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: rootEnvPath });

const PLACEHOLDER_KEYS = new Set(['', 'gsk_your_groq_api_key_here']);
const rawGroqKey = (process.env.GROQ_API_KEY || '').trim();
const parsedTimeout = Number.parseInt(process.env.GROQ_TIMEOUT_MS || '5000', 10);
const parsedPort = Number.parseInt(process.env.PORT || '5000', 10);

function parseOrigins(rawOrigins) {
  const list = String(rawOrigins || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return list.length > 0 ? list : ['http://localhost:5173'];
}

const clientOrigins = parseOrigins(process.env.CLIENT_ORIGIN);
const nodeEnv = process.env.NODE_ENV || 'development';
const rawJwtSecret = (process.env.JWT_SECRET || '').trim();

if (nodeEnv === 'production' && !rawJwtSecret) {
  console.warn(
    '[SiagaKur] Warning: JWT_SECRET is using the development fallback in production.'
  );
}

export const env = {
  port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 5000,
  nodeEnv,
  clientOrigin: clientOrigins[0],
  clientOrigins,
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: rawJwtSecret || 'siagakur_padeco2026_local_dev_hmac_secret_key',
  groqApiKey: PLACEHOLDER_KEYS.has(rawGroqKey) ? '' : rawGroqKey,
  groqModel: (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim(),
  groqTimeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 5000,
};
