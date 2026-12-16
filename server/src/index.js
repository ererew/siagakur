import { createApp } from './app.js';
import { env } from './lib/env.js';
import { pool } from './lib/db.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`[SiagaKur Server] Listening on http://localhost:${env.port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
