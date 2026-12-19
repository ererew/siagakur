const args = process.argv.slice(2);
const readOnly = args.includes('--readonly');
const apiArg = args.find((arg) => arg.startsWith('--api='));

function normalizeApiUrl(raw) {
  const cleaned = String(raw || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(cleaned) && !cleaned.endsWith('/api')) {
    return `${cleaned}/api`;
  }
  return cleaned;
}

const API_BASE_URL = normalizeApiUrl(
  apiArg ? apiArg.slice('--api='.length) : process.env.API_BASE_URL
);
const DEMO_EMAIL = process.env.SMOKE_EMAIL || 'sari.katering@siagakur.id';
const DEMO_PASSWORD = process.env.SMOKE_PASSWORD || 'siagakur123';

const results = [];

function record(name, passed, detail) {
  results.push({ name, passed, detail });
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name} - ${detail}`);
}

async function requestJson(path, options = {}, token = '') {
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

async function runCheck(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail);
  } catch (err) {
    record(name, false, err?.message || String(err));
  }
}

async function main() {
  console.log(`[SiagaKur Smoke Check] Target: ${API_BASE_URL}`);
  console.log(`[SiagaKur Smoke Check] Mode: ${readOnly ? 'READONLY' : 'FULL'}`);

  let authToken = '';
  let umkmId = 1;

  await runCheck('GET /health', async () => {
    const res = await requestJson('/health');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (res.data.status !== 'ok') throw new Error(`status=${res.data.status}`);
    if (res.data.db !== 'connected') throw new Error(`db=${res.data.db}`);
    if (typeof res.data.db_latency_ms !== 'number' || res.data.db_latency_ms < 0) {
      throw new Error(`db_latency_ms tidak valid: ${res.data.db_latency_ms}`);
    }
    if (!['ready', 'cooldown', 'fallback_only'].includes(res.data.ai_status)) {
      throw new Error(`ai_status tidak valid: ${res.data.ai_status}`);
    }
    return `db=connected (${res.data.db_latency_ms}ms), ai_status=${res.data.ai_status}`;
  });

  await runCheck('GET /public/stats', async () => {
    const res = await requestJson('/public/stats');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const totalUmkm = Number(res.data?.stats?.total_umkm ?? res.data?.total_umkm ?? 0);
    if (!Number.isFinite(totalUmkm) || totalUmkm < 1) {
      throw new Error(`total_umkm=${totalUmkm}`);
    }
    return `total_umkm=${totalUmkm}`;
  });

  await runCheck('POST /auth/login (UMKM demo)', async () => {
    const res = await requestJson('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.data?.error?.message || 'gagal login'}`);
    if (!res.data?.token) throw new Error('Token JWT tidak dikembalikan');
    authToken = res.data.token;
    return `user=${res.data?.user?.email || DEMO_EMAIL}, role=${res.data?.user?.role || '-'}`;
  });

  await runCheck('GET /umkm (multi-profil)', async () => {
    if (!authToken) throw new Error('Dilewati karena login gagal');
    const res = await requestJson('/umkm', {}, authToken);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const profiles = Array.isArray(res.data?.profiles) ? res.data.profiles : [];
    if (profiles.length < 1) throw new Error('Daftar profil kosong');
    umkmId = Number(profiles[0].id || 1);
    return `profiles=${profiles.length}, active_id=${umkmId}`;
  });

  await runCheck('GET /umkm/:id/summary (simulasi SQL)', async () => {
    if (!authToken) throw new Error('Dilewati karena login gagal');
    const res = await requestJson(
      `/umkm/${umkmId}/summary?plafon=25000000&tenor=24`,
      {},
      authToken
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ev = res.data?.evaluation;
    if (!ev) throw new Error('evaluation tidak tersedia');
    if (ev.readiness_score == null || ev.dsr_percent == null || ev.monthly_installment == null) {
      throw new Error('Field evaluasi SQL tidak lengkap');
    }
    return `score=${ev.readiness_score}/100, dsr=${ev.dsr_percent}%, installment=${ev.monthly_installment}`;
  });

  await runCheck('POST /transactions/parse', async () => {
    if (!authToken) throw new Error('Dilewati karena login gagal');
    const res = await requestJson(
      '/transactions/parse',
      {
        method: 'POST',
        body: JSON.stringify({ raw_text: 'Jual katering rapat 1.5jt' }),
      },
      authToken
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = res.data?.parsed || res.data;
    if (Number(parsed?.amount) !== 1500000) {
      throw new Error(`Nominal tidak sesuai: ${parsed?.amount}`);
    }
    if (!['GROQ', 'RULE_FALLBACK'].includes(parsed?.source)) {
      throw new Error(`source tidak valid: ${parsed?.source}`);
    }
    return `amount=${parsed.amount}, tx_type=${parsed.tx_type}, source=${parsed.source}`;
  });

  if (!readOnly) {
    await runCheck('POST /agent/audit (HITL PENDING_HUMAN)', async () => {
      if (!authToken) throw new Error('Dilewati karena login gagal');
      const res = await requestJson(
        '/agent/audit',
        {
          method: 'POST',
          body: JSON.stringify({
            umkm_id: umkmId,
            requested_plafon: 25000000,
            requested_tenor: 24,
          }),
        },
        authToken
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const status = res.data?.proposal?.status;
      if (status !== 'PENDING_HUMAN') {
        throw new Error(`Melanggar aturan HITL: status=${status}`);
      }
      return `proposal_id=${res.data.proposal.id}, status=${status}, source=${res.data.proposal.narrative_source}`;
    });

    await runCheck('POST /agent/assistant/ask (Asisten Siaga)', async () => {
      if (!authToken) throw new Error('Dilewati karena login gagal');
      const res = await requestJson(
        '/agent/assistant/ask',
        {
          method: 'POST',
          body: JSON.stringify({
            umkm_id: umkmId,
            question: 'Berapa skor kesiapan KUR dan plafon aman saya?',
            plafon: 25000000,
            tenor: 24,
          }),
        },
        authToken
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.data?.error?.message || 'gagal'}`);
      if (!['GROQ', 'RULE_FALLBACK'].includes(res.data?.source)) {
        throw new Error(`source tidak valid: ${res.data?.source}`);
      }
      const reply = String(res.data?.assistant_message?.content || '');
      if (!reply) throw new Error('Balasan Asisten Siaga kosong');
      return `source=${res.data.source}, reply_len=${reply.length}`;
    });
  } else {
    console.log('[SKIP] POST /agent/audit & POST /agent/assistant/ask (--readonly aktif)');
  }

  const failed = results.filter((item) => !item.passed);
  console.log('');
  console.log(
    `[SiagaKur Smoke Check] Summary: ${results.length - failed.length}/${results.length} PASS, ${failed.length} FAIL`
  );

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[SiagaKur Smoke Check] Fatal error:', err?.message || err);
  process.exitCode = 1;
});
