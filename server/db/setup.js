import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/lib/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function setupDatabase() {
  const shouldReset = process.argv.includes('--reset');

  const schemaSql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  const seedSql = await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8');

  console.log('[SiagaKur DB] Applying schema and stored functions...');
  await pool.query(schemaSql);

  if (shouldReset) {
    console.log('[SiagaKur DB] Resetting existing tables...');
    await pool.query(
      'TRUNCATE agent_audit_logs, kur_audit_proposals, transactions, umkm_profiles RESTART IDENTITY CASCADE'
    );
  }

  console.log('[SiagaKur DB] Applying seed data...');
  await pool.query(seedSql);

  const profileCount = await pool.query('SELECT COUNT(*)::INT AS count FROM umkm_profiles');
  const txCount = await pool.query('SELECT COUNT(*)::INT AS count FROM transactions');
  const proposalCount = await pool.query('SELECT COUNT(*)::INT AS count FROM kur_audit_proposals');
  const logCount = await pool.query('SELECT COUNT(*)::INT AS count FROM agent_audit_logs');

  console.log(
    `[SiagaKur DB] Ready. Profiles: ${profileCount.rows[0].count}, Transactions: ${txCount.rows[0].count}, Proposals: ${proposalCount.rows[0].count}, AuditLogs: ${logCount.rows[0].count}`
  );
}

setupDatabase()
  .catch((err) => {
    console.error('[SiagaKur DB] Setup failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
