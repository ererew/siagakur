import { env } from '../lib/env.js';
import {
  answerUmkmQuestionFallback,
  deriveAssistantActions,
  generateNarrativeFallback,
  parseTransactionFallback,
} from './ruleFallback.js';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const ALLOWED_TX_TYPES = new Set(['INCOME', 'EXPENSE', 'PRIVE']);
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 30000;
const MAX_RATE_LIMIT_COOLDOWN_MS = 60000;

let rateLimitedUntilMs = 0;

export function getGroqRuntimeStatus() {
  if (!env.groqApiKey) {
    return {
      ai_status: 'fallback_only',
      cooldown_remaining_ms: 0,
    };
  }
  const remaining = Math.max(0, rateLimitedUntilMs - Date.now());
  return {
    ai_status: remaining > 0 ? 'cooldown' : 'ready',
    cooldown_remaining_ms: remaining,
  };
}

function stripJsonCodeFence(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function callGroqChat({ messages, jsonMode = false }) {
  if (!env.groqApiKey) {
    const err = new Error('GROQ_API_KEY_EMPTY');
    err.code = 'GROQ_API_KEY_EMPTY';
    throw err;
  }

  if (Date.now() < rateLimitedUntilMs) {
    const err = new Error('GROQ_RATE_LIMIT_COOLDOWN');
    err.code = 'GROQ_RATE_LIMITED';
    err.latencyMs = 0;
    throw err;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.groqTimeoutMs);
  const startedAt = Date.now();

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.groqApiKey}`,
      },
      body: JSON.stringify({
        model: env.groqModel,
        temperature: 0.1,
        messages,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    });

    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      let code = `GROQ_HTTP_${response.status}`;
      if (response.status === 429) {
        code = 'GROQ_RATE_LIMITED';
        const retryAfterSec = Number.parseFloat(response.headers?.get?.('retry-after') || '');
        const cooldownMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(MAX_RATE_LIMIT_COOLDOWN_MS, Math.round(retryAfterSec * 1000))
          : DEFAULT_RATE_LIMIT_COOLDOWN_MS;
        rateLimitedUntilMs = Date.now() + cooldownMs;
      } else if (response.status === 401 || response.status === 403) {
        code = 'GROQ_AUTH_ERROR';
      } else if (response.status >= 500) {
        code = 'GROQ_SERVER_ERROR';
      }
      const err = new Error(code);
      err.code = code;
      err.latencyMs = latencyMs;
      throw err;
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      const err = new Error('GROQ_EMPTY_CONTENT');
      err.code = 'GROQ_EMPTY_CONTENT';
      err.latencyMs = latencyMs;
      throw err;
    }

    return { content: content.trim(), latencyMs };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`GROQ_TIMEOUT_${env.groqTimeoutMs}MS`);
      timeoutErr.code = 'GROQ_TIMEOUT';
      timeoutErr.latencyMs = Date.now() - startedAt;
      throw timeoutErr;
    }
    if (!err.code) {
      err.code = 'GROQ_NETWORK_ERROR';
      err.latencyMs = Date.now() - startedAt;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function validateParsedTransaction(parsed, rawText) {
  if (!parsed || typeof parsed !== 'object') return null;

  const txType = String(parsed.tx_type || '').toUpperCase().trim();
  const category = String(parsed.category || '').trim();
  const amount = Number(parsed.amount);
  const isFlagged = Boolean(parsed.is_flagged || txType === 'PRIVE');
  const flagReason = parsed.flag_reason ? String(parsed.flag_reason).trim() : null;

  if (!ALLOWED_TX_TYPES.has(txType)) return null;
  if (!category) return null;
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return {
    raw_text: rawText,
    tx_type: txType,
    category: category.slice(0, 80),
    amount: Math.round(amount),
    tx_date: new Date().toISOString().slice(0, 10),
    is_flagged: isFlagged,
    flag_reason: isFlagged
      ? flagReason || 'Perlu verifikasi pemilik usaha (indikasi prive atau anomali).'
      : null,
    source: 'GROQ',
    fallback_reason: null,
  };
}

export async function parseTransactionWithAI(rawText) {
  const cleanedText = String(rawText || '').trim();
  const startedAt = Date.now();

  if (!env.groqApiKey) {
    const fallback = parseTransactionFallback(cleanedText, 'GROQ_API_KEY_EMPTY');
    return { ...fallback, latency_ms: Date.now() - startedAt };
  }

  try {
    const { content, latencyMs } = await callGroqChat({
      jsonMode: true,
      messages: [
        {
          role: 'system',
          content:
            'Anda parser pembukuan UMKM Indonesia. Ubah satu catatan transaksi menjadi JSON valid dengan key: tx_type ("INCOME" | "EXPENSE" | "PRIVE"), category (string singkat Bahasa Indonesia), amount (number Rupiah integer positif, ubah jt/rb/k ke angka penuh), is_flagged (boolean true jika pengeluaran pribadi/prive atau keterangan mencurigakan/tidak jelas), flag_reason (string atau null). Jangan beri teks lain di luar JSON.',
        },
        {
          role: 'user',
          content: cleanedText,
        },
      ],
    });

    const parsedJson = JSON.parse(stripJsonCodeFence(content));
    const validated = validateParsedTransaction(parsedJson, cleanedText);
    if (!validated) {
      const fallback = parseTransactionFallback(cleanedText, 'GROQ_INVALID_SCHEMA');
      return { ...fallback, latency_ms: latencyMs };
    }

    return {
      ...validated,
      latency_ms: latencyMs,
    };
  } catch (err) {
    const reason = err.code || 'GROQ_PARSE_ERROR';
    const fallback = parseTransactionFallback(cleanedText, reason);
    return {
      ...fallback,
      latency_ms: err.latencyMs ?? Date.now() - startedAt,
    };
  }
}

export async function generateAuditNarrativeWithAI({
  evaluation,
  flaggedTransactions = [],
  stage = 'PENDING_HUMAN',
}) {
  const startedAt = Date.now();

  if (!env.groqApiKey) {
    const fallback = generateNarrativeFallback(
      evaluation,
      flaggedTransactions,
      stage,
      'GROQ_API_KEY_EMPTY'
    );
    return { ...fallback, latency_ms: Date.now() - startedAt };
  }

  try {
    const flaggedSummary = flaggedTransactions
      .slice(0, 5)
      .map((tx) => `- ${tx.raw_text} (${tx.tx_type}, Rp ${tx.amount})`)
      .join('\n');

    const { content, latencyMs } = await callGroqChat({
      jsonMode: false,
      messages: [
        {
          role: 'system',
          content:
            'Anda analis kredit UMKM yang menyusun ringkasan naratif singkat (3-4 kalimat Bahasa Indonesia) untuk aplikasi SiagaKur. ATURAN KETAT: Dilarang menghitung ulang, mengubah, atau mengarang angka apa pun. Gunakan persis angka dari data SQL yang diberikan.',
        },
        {
          role: 'user',
          content: [
            `Tahap: ${stage}`,
            `Data Evaluasi SQL (gunakan angka ini persis apa adanya):`,
            JSON.stringify({
              readiness_score: evaluation.readiness_score,
              readiness_grade: evaluation.readiness_grade,
              requested_plafon: evaluation.requested_plafon,
              requested_tenor: evaluation.requested_tenor,
              monthly_installment: evaluation.monthly_installment,
              monthly_net_profit: evaluation.monthly_net_profit,
              dsr_percent: evaluation.dsr_percent,
              total_prive: evaluation.total_prive,
              prive_ratio_percent: evaluation.prive_ratio_percent,
              unreviewed_flagged_count: evaluation.unreviewed_flagged_count,
              recommended_plafon: evaluation.recommended_plafon,
              recommended_tenor: evaluation.recommended_tenor,
            }),
            flaggedSummary ? `Transaksi perlu perhatian:\n${flaggedSummary}` : 'Tidak ada transaksi flagged.',
          ].join('\n\n'),
        },
      ],
    });

    return {
      narrative: content,
      source: 'GROQ',
      fallback_reason: null,
      latency_ms: latencyMs,
    };
  } catch (err) {
    const reason = err.code || 'GROQ_NARRATIVE_ERROR';
    const fallback = generateNarrativeFallback(
      evaluation,
      flaggedTransactions,
      stage,
      reason
    );
    return {
      ...fallback,
      latency_ms: err.latencyMs ?? Date.now() - startedAt,
    };
  }
}

export async function answerUmkmQuestionWithAI({
  question,
  context,
  history = [],
}) {
  const startedAt = Date.now();
  const suggestedActions = deriveAssistantActions(question, context);

  if (!env.groqApiKey) {
    const fallback = answerUmkmQuestionFallback(question, context, 'GROQ_API_KEY_EMPTY');
    return {
      ...fallback,
      latency_ms: Date.now() - startedAt,
    };
  }

  try {
    const recentHistory = history
      .slice(-6)
      .map((item) => ({
        role: item.role === 'assistant' ? 'assistant' : 'user',
        content: String(item.content || '').slice(0, 400),
      }));

    const ev = context?.evaluation || {};
    const profile = context?.profile || {};
    const proposal = context?.latest_proposal || null;
    const flagged = Array.isArray(context?.flagged_transactions)
      ? context.flagged_transactions.slice(0, 5)
      : [];

    const groundedContext = {
      business_name: profile.business_name,
      owner_name: profile.owner_name,
      sector: profile.sector,
      district: profile.district,
      has_nib: Boolean(profile.has_nib),
      has_pirt: Boolean(profile.has_pirt),
      has_halal: Boolean(profile.has_halal),
      bank_consent: Boolean(profile.bank_consent),
      months_recorded: ev.months_recorded,
      total_transactions: ev.total_transactions,
      total_income: ev.total_income,
      total_expense: ev.total_expense,
      total_prive: ev.total_prive,
      net_profit: ev.net_profit,
      monthly_net_profit: ev.monthly_net_profit,
      profit_margin_percent: ev.profit_margin_percent,
      prive_ratio_percent: ev.prive_ratio_percent,
      requested_plafon: ev.requested_plafon,
      requested_tenor: ev.requested_tenor,
      monthly_installment: ev.monthly_installment,
      dsr_percent: ev.dsr_percent,
      readiness_score: ev.readiness_score,
      score_breakdown: {
        dsr: ev.score_dsr,
        margin: ev.score_margin,
        consistency: ev.score_consistency,
        governance: ev.score_governance,
      },
      recommended_plafon: ev.recommended_plafon,
      recommended_tenor: ev.recommended_tenor,
      unreviewed_flagged_count: ev.unreviewed_flagged_count,
      flagged_samples: flagged.map((tx) => ({
        raw_text: tx.raw_text,
        tx_type: tx.tx_type,
        amount: tx.amount,
      })),
      latest_proposal_status: proposal?.status || 'NONE',
      current_year_income: ev.current_year_income,
      tax_exempt_threshold: ev.tax_exempt_threshold,
      estimated_pph_final: ev.estimated_pph_final,
    };

    const { content, latencyMs } = await callGroqChat({
      jsonMode: false,
      messages: [
        {
          role: 'system',
          content: [
            'Anda adalah Asisten Siaga, pendamping pembukuan dan kesiapan KUR untuk pemilik UMKM di aplikasi SiagaKur.',
            'Jawab ringkas, ramah, dan langsung ke poin (maksimal 3-4 kalimat Bahasa Indonesia, tanpa emoji dan tanpa tanda em dash).',
            'ATURAN KETAT: Dilarang menghitung ulang, mengubah, atau mengarang angka apa pun. Gunakan persis angka dari data SQL yang diberikan.',
            'Jangan pernah mengklaim keputusan persetujuan kredit resmi bank atau sertifikasi resmi OJK, dan jangan pernah menyatakan dossier disetujui otomatis.',
          ].join(' '),
        },
        {
          role: 'user',
          content: `Data aktual usaha dari PostgreSQL (gunakan angka ini persis apa adanya):\n${JSON.stringify(groundedContext)}`,
        },
        ...recentHistory,
        {
          role: 'user',
          content: String(question || '').trim(),
        },
      ],
    });

    return {
      answer: content,
      source: 'GROQ',
      fallback_reason: null,
      latency_ms: latencyMs,
      suggested_actions: suggestedActions,
    };
  } catch (err) {
    const reason = err.code || 'GROQ_ASSISTANT_ERROR';
    const fallback = answerUmkmQuestionFallback(question, context, reason);
    return {
      ...fallback,
      latency_ms: err.latencyMs ?? Date.now() - startedAt,
    };
  }
}
