import assert from 'node:assert/strict';
import { env } from '../src/lib/env.js';
import {
  generateAuditNarrativeWithAI,
  parseTransactionWithAI,
} from '../src/agent/groqClient.js';

const SAMPLE_EVALUATION = {
  readiness_score: 78,
  readiness_grade: 'SIAP',
  requested_plafon: 25000000,
  requested_tenor: 24,
  monthly_installment: 1108015,
  monthly_net_profit: 4300000,
  dsr_percent: 25.77,
  total_prive: 1000000,
  prive_ratio_percent: 2.9,
  unreviewed_flagged_count: 4,
  recommended_plafon: 33000000,
  recommended_tenor: 24,
};

const SAMPLE_FLAGGED = [
  {
    raw_text: 'Ambil 200rb buat pulsa pribadi',
    tx_type: 'PRIVE',
    amount: 200000,
  },
];

async function runTests() {
  const originalKey = env.groqApiKey;
  const originalTimeout = env.groqTimeoutMs;

  console.log('=== SiagaKur AI & Fallback Verification ===');

  // Skenario A: RULE_FALLBACK saat GROQ_API_KEY kosong
  console.log('\n[Scenario A] RULE_FALLBACK when GROQ_API_KEY is empty...');
  env.groqApiKey = '';

  const parsedIncome = await parseTransactionWithAI('Jual katering 1.2jt');
  assert.equal(parsedIncome.source, 'RULE_FALLBACK');
  assert.equal(parsedIncome.tx_type, 'INCOME');
  assert.equal(parsedIncome.amount, 1200000);
  assert.equal(parsedIncome.is_flagged, false);

  const parsedPrive = await parseTransactionWithAI('Ambil 200rb buat pulsa pribadi');
  assert.equal(parsedPrive.source, 'RULE_FALLBACK');
  assert.equal(parsedPrive.tx_type, 'PRIVE');
  assert.equal(parsedPrive.amount, 200000);
  assert.equal(parsedPrive.is_flagged, true);

  const fallbackNarrative = await generateAuditNarrativeWithAI({
    evaluation: SAMPLE_EVALUATION,
    flaggedTransactions: SAMPLE_FLAGGED,
    stage: 'PENDING_HUMAN',
  });
  assert.equal(fallbackNarrative.source, 'RULE_FALLBACK');
  assert.ok(fallbackNarrative.narrative.includes('78/100'));
  assert.ok(fallbackNarrative.narrative.includes('25.77%'));
  assert.ok(fallbackNarrative.narrative.includes('PENDING_HUMAN'));
  console.log('  PASS: Parsing and narrative fallback succeeded cleanly.');

  // Skenario B: RULE_FALLBACK saat timeout ketat / error jaringan Groq
  console.log('\n[Scenario B] RULE_FALLBACK resilience on 1ms Groq timeout...');
  env.groqApiKey = 'gsk_simulated_timeout_test';
  env.groqTimeoutMs = 1;

  const timeoutFallback = await parseTransactionWithAI('Jual katering 1.2jt');
  assert.equal(timeoutFallback.source, 'RULE_FALLBACK');
  assert.equal(timeoutFallback.tx_type, 'INCOME');
  assert.equal(timeoutFallback.amount, 1200000);
  console.log(
    `  PASS: Timeout gracefully recovered via RULE_FALLBACK (reason=${timeoutFallback.fallback_reason}).`
  );

  // Pulihkan konfigurasi asli
  env.groqApiKey = originalKey;
  env.groqTimeoutMs = originalTimeout;

  // Skenario C: GROQ Live (otomatis jalan jika GROQ_API_KEY di .env terisi)
  console.log('\n[Scenario C] Live GROQ API test...');
  if (!env.groqApiKey) {
    console.log(
      '  [SKIPPED] GROQ_API_KEY di .env masih kosong (mode RULE_FALLBACK aktif).'
    );
    console.log(
      '  Untuk menguji mode GROQ live: isi GROQ_API_KEY di .env lalu jalankan kembali: npm run test:ai --prefix server'
    );
  } else {
    const liveIncome = await parseTransactionWithAI('Jual katering 1.2jt');
    assert.equal(liveIncome.source, 'GROQ');
    assert.equal(liveIncome.tx_type, 'INCOME');
    assert.equal(liveIncome.amount, 1200000);

    const livePrive = await parseTransactionWithAI('Ambil 200rb buat pulsa pribadi');
    assert.equal(livePrive.source, 'GROQ');
    assert.equal(livePrive.tx_type, 'PRIVE');
    assert.equal(livePrive.amount, 200000);
    assert.equal(livePrive.is_flagged, true);

    const liveNarrative = await generateAuditNarrativeWithAI({
      evaluation: SAMPLE_EVALUATION,
      flaggedTransactions: SAMPLE_FLAGGED,
      stage: 'PENDING_HUMAN',
    });
    assert.equal(liveNarrative.source, 'GROQ');
    assert.ok(liveNarrative.narrative.length > 20);

    console.log(
      `  PASS: Live GROQ parsing & narrative succeeded (latencies: ${liveIncome.latency_ms}ms, ${livePrive.latency_ms}ms, ${liveNarrative.latency_ms}ms).`
    );
  }

  console.log('\nVerification completed.');
}

runTests().catch((err) => {
  console.error('AI verification failed:', err);
  process.exit(1);
});
