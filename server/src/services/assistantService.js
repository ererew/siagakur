import { query, withTransaction } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';
import { answerUmkmQuestionWithAI } from '../agent/groqClient.js';
import { logAiInvocation, logUserActivity } from './telemetryService.js';

const MAX_MESSAGES_PER_UMKM = 20;

async function assertUmkmAccess(umkmId, actor) {
  const profileRes = await query(
    `SELECT *
     FROM umkm_profiles
     WHERE id = $1`,
    [umkmId]
  );

  if (profileRes.rows.length === 0) {
    throw new AppError(`Profil UMKM #${umkmId} tidak ditemukan.`, 404);
  }

  const profile = profileRes.rows[0];

  if (
    actor &&
    actor.role === 'UMKM_OWNER' &&
    profile.user_id !== null &&
    Number(profile.user_id) !== Number(actor.id)
  ) {
    throw new AppError('Anda tidak memiliki akses ke profil UMKM ini.', 403);
  }

  return profile;
}

export async function listAssistantMessages({ umkmId, actor }) {
  await assertUmkmAccess(umkmId, actor);

  const res = await query(
    `SELECT id, umkm_id, role, content, source, suggested_actions, created_at
     FROM assistant_messages
     WHERE umkm_id = $1
     ORDER BY created_at ASC, id ASC
     LIMIT $2`,
    [umkmId, MAX_MESSAGES_PER_UMKM]
  );

  return res.rows;
}

export async function clearAssistantMessages({ umkmId, actor }) {
  await assertUmkmAccess(umkmId, actor);

  await query('DELETE FROM assistant_messages WHERE umkm_id = $1', [umkmId]);
  return { cleared: true };
}

export async function askAssistant({
  umkmId,
  question,
  plafon = null,
  tenor = null,
  actor = null,
}) {
  const cleanedQuestion = String(question || '').trim();
  if (!cleanedQuestion) {
    throw new AppError('Pertanyaan tidak boleh kosong.', 400);
  }
  if (cleanedQuestion.length > 500) {
    throw new AppError('Pertanyaan maksimal 500 karakter.', 400);
  }

  const profile = await assertUmkmAccess(umkmId, actor);

  const [evalRes, proposalRes, flaggedRes, historyRes] = await Promise.all([
    query('SELECT * FROM fn_evaluate_kur_readiness($1, $2, $3)', [umkmId, plafon, tenor]),
    query(
      `SELECT id, status, readiness_score, dsr_percent, approved_at, created_at
       FROM kur_audit_proposals
       WHERE umkm_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 1`,
      [umkmId]
    ),
    query(
      `SELECT id, raw_text, tx_type, amount, tx_date
       FROM transactions
       WHERE umkm_id = $1
         AND (is_flagged = TRUE OR tx_type = 'PRIVE')
         AND reviewed_by_human = FALSE
       ORDER BY tx_date DESC, id DESC
       LIMIT 5`,
      [umkmId]
    ),
    query(
      `SELECT role, content
       FROM assistant_messages
       WHERE umkm_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 6`,
      [umkmId]
    ),
  ]);

  const context = {
    profile,
    evaluation: evalRes.rows[0] || {},
    latest_proposal: proposalRes.rows[0] || null,
    flagged_transactions: flaggedRes.rows || [],
  };

  const history = [...historyRes.rows].reverse();

  const aiReply = await answerUmkmQuestionWithAI({
    question: cleanedQuestion,
    context,
    history,
  });

  logAiInvocation({
    featureKey: 'assistant_qa',
    source: aiReply.source,
    fallbackReason: aiReply.fallback_reason,
    latencyMs: aiReply.latency_ms,
  });

  const saved = await withTransaction(async (client) => {
    const userInsert = await client.query(
      `INSERT INTO assistant_messages (umkm_id, user_id, role, content, source, suggested_actions)
       VALUES ($1, $2, 'user', $3, 'USER', '[]'::jsonb)
       RETURNING id, umkm_id, role, content, source, suggested_actions, created_at`,
      [umkmId, actor?.id || null, cleanedQuestion]
    );

    const botInsert = await client.query(
      `INSERT INTO assistant_messages (umkm_id, user_id, role, content, source, suggested_actions)
       VALUES ($1, $2, 'assistant', $3, $4, $5::jsonb)
       RETURNING id, umkm_id, role, content, source, suggested_actions, created_at`,
      [
        umkmId,
        actor?.id || null,
        aiReply.answer,
        aiReply.source,
        JSON.stringify(aiReply.suggested_actions || []),
      ]
    );

    await client.query(
      `DELETE FROM assistant_messages
       WHERE umkm_id = $1
         AND id NOT IN (
           SELECT id
           FROM assistant_messages
           WHERE umkm_id = $1
           ORDER BY created_at DESC, id DESC
           LIMIT $2
         )`,
      [umkmId, MAX_MESSAGES_PER_UMKM]
    );

    return {
      user_message: userInsert.rows[0],
      assistant_message: botInsert.rows[0],
    };
  });

  logUserActivity({
    userId: actor?.id || null,
    actorName: actor?.organization_name || actor?.full_name || profile.business_name,
    actorRole: actor?.role || 'UMKM_OWNER',
    actionType: 'ASK_ASSISTANT',
    actionDetail: `Bertanya ke Asisten Siaga (${aiReply.source}) untuk ${profile.business_name}`,
  });

  return {
    ...saved,
    source: aiReply.source,
    fallback_reason: aiReply.fallback_reason,
    latency_ms: aiReply.latency_ms,
    suggested_actions: aiReply.suggested_actions || [],
  };
}
