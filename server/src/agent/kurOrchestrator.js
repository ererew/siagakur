import { withTransaction } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';
import { logAiInvocation } from '../services/telemetryService.js';
import { generateAuditNarrativeWithAI } from './groqClient.js';

async function insertAuditLog(
  client,
  { proposalId, stepName, stepStatus, source, latencyMs = 0, payload = {} }
) {
  const result = await client.query(
    `INSERT INTO agent_audit_logs (
       proposal_id,
       step_name,
       step_status,
       source,
       latency_ms,
       payload_json
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING *`,
    [proposalId, stepName, stepStatus, source, latencyMs, JSON.stringify(payload)]
  );
  return result.rows[0];
}

function buildDossierPayload(profile, proposal) {
  if (!proposal || proposal.status !== 'APPROVED') {
    return null;
  }

  return {
    unlocked: true,
    approved_at: proposal.approved_at,
    business_name: profile.business_name,
    owner_name: profile.owner_name,
    sector: profile.sector,
    district: profile.district || 'Coblong',
    has_nib: Boolean(profile.has_nib),
    has_pirt: Boolean(profile.has_pirt),
    has_halal: Boolean(profile.has_halal),
    bank_consent: Boolean(profile.bank_consent),
    requested_plafon: Number(proposal.requested_plafon),
    requested_tenor: Number(proposal.requested_tenor),
    readiness_score: Number(proposal.readiness_score),
    dsr_percent: Number(proposal.dsr_percent),
    monthly_installment: Number(proposal.monthly_installment),
    monthly_net_profit: Number(proposal.monthly_net_profit),
    total_income: Number(proposal.total_income),
    total_expense: Number(proposal.total_expense),
    total_prive: Number(proposal.total_prive),
    prive_ratio_percent: Number(proposal.prive_ratio_percent),
    recommended_plafon: Number(proposal.recommended_plafon),
    recommended_tenor: Number(proposal.recommended_tenor),
    executive_summary: proposal.ai_narrative,
    narrative_source: proposal.narrative_source,
  };
}

export async function runKurAudit({
  umkmId = 1,
  requestedPlafon = null,
  requestedTenor = null,
}) {
  const sqlStart = Date.now();

  return withTransaction(async (client) => {
    const profileRes = await client.query(
      'SELECT * FROM umkm_profiles WHERE id = $1',
      [umkmId]
    );
    if (profileRes.rows.length === 0) {
      throw new AppError(`UMKM profile ${umkmId} not found`, 404);
    }

    const evalRes = await client.query(
      'SELECT * FROM fn_evaluate_kur_readiness($1, $2, $3)',
      [umkmId, requestedPlafon, requestedTenor]
    );
    const evaluation = evalRes.rows[0];
    const sqlLatency = Date.now() - sqlStart;

    const anomalyStart = Date.now();
    const flaggedRes = await client.query(
      `SELECT id, raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, reviewed_by_human
       FROM transactions
       WHERE umkm_id = $1
         AND (is_flagged = TRUE OR tx_type = 'PRIVE')
         AND reviewed_by_human = FALSE
       ORDER BY tx_date DESC, id DESC`,
      [umkmId]
    );
    const flaggedTransactions = flaggedRes.rows;
    const anomalyLatency = Date.now() - anomalyStart;

    const narrativeResult = await generateAuditNarrativeWithAI({
      evaluation,
      flaggedTransactions,
      stage: 'PENDING_HUMAN',
    });
    logAiInvocation({
      featureKey: 'audit_narrative_pending',
      source: narrativeResult.source,
      fallbackReason: narrativeResult.fallback_reason,
      latencyMs: narrativeResult.latency_ms,
    });

    // Agen WAJIB berhenti pada status PENDING_HUMAN (dilarang auto-approve)
    const proposalInsert = await client.query(
      `INSERT INTO kur_audit_proposals (
         umkm_id,
         status,
         requested_plafon,
         requested_tenor,
         readiness_score,
         dsr_percent,
         monthly_installment,
         monthly_net_profit,
         total_income,
         total_expense,
         total_prive,
         prive_ratio_percent,
         recommended_plafon,
         recommended_tenor,
         flagged_count,
         ai_narrative,
         narrative_source
       )
       VALUES ($1, 'PENDING_HUMAN', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [
        umkmId,
        evaluation.requested_plafon,
        evaluation.requested_tenor,
        evaluation.readiness_score,
        evaluation.dsr_percent,
        evaluation.monthly_installment,
        evaluation.monthly_net_profit,
        evaluation.total_income,
        evaluation.total_expense,
        evaluation.total_prive,
        evaluation.prive_ratio_percent,
        evaluation.recommended_plafon,
        evaluation.recommended_tenor,
        evaluation.unreviewed_flagged_count,
        narrativeResult.narrative,
        narrativeResult.source,
      ]
    );
    const proposal = proposalInsert.rows[0];

    const logs = [];
    logs.push(
      await insertAuditLog(client, {
        proposalId: proposal.id,
        stepName: 'SQL_EVALUATION',
        stepStatus: 'COMPLETED',
        source: 'SQL',
        latencyMs: sqlLatency,
        payload: {
          readiness_score: Number(evaluation.readiness_score),
          readiness_grade: evaluation.readiness_grade,
          dsr_percent: Number(evaluation.dsr_percent),
          monthly_installment: Number(evaluation.monthly_installment),
          monthly_net_profit: Number(evaluation.monthly_net_profit),
        },
      })
    );

    logs.push(
      await insertAuditLog(client, {
        proposalId: proposal.id,
        stepName: 'ANOMALY_CHECK',
        stepStatus: 'COMPLETED',
        source: 'SQL',
        latencyMs: anomalyLatency,
        payload: {
          unreviewed_flagged_count: Number(evaluation.unreviewed_flagged_count),
          flagged_transaction_ids: flaggedTransactions.map((tx) => tx.id),
        },
      })
    );

    logs.push(
      await insertAuditLog(client, {
        proposalId: proposal.id,
        stepName: 'NARRATIVE_GENERATION',
        stepStatus: narrativeResult.source === 'RULE_FALLBACK' ? 'FALLBACK' : 'COMPLETED',
        source: narrativeResult.source,
        latencyMs: narrativeResult.latency_ms,
        payload: {
          fallback_reason: narrativeResult.fallback_reason,
        },
      })
    );

    logs.push(
      await insertAuditLog(client, {
        proposalId: proposal.id,
        stepName: 'AWAITING_HUMAN_APPROVAL',
        stepStatus: 'WAITING_HUMAN',
        source: 'SYSTEM',
        latencyMs: 0,
        payload: {
          proposal_status: 'PENDING_HUMAN',
          requires_human_review: true,
        },
      })
    );

    return {
      proposal,
      evaluation,
      flagged_transactions: flaggedTransactions,
      audit_logs: logs,
      dossier: null,
    };
  });
}

export async function approveKurProposal({
  proposalId,
  requestedPlafon = null,
  requestedTenor = null,
}) {
  return withTransaction(async (client) => {
    const existingRes = await client.query(
      'SELECT * FROM kur_audit_proposals WHERE id = $1 FOR UPDATE',
      [proposalId]
    );
    if (existingRes.rows.length === 0) {
      throw new AppError(`Audit proposal ${proposalId} not found`, 404);
    }

    const existing = existingRes.rows[0];
    if (existing.status !== 'PENDING_HUMAN') {
      throw new AppError(
        `Proposal ${proposalId} sudah berstatus ${existing.status} dan tidak dapat disetujui ulang.`,
        409
      );
    }

    const profileRes = await client.query(
      'SELECT * FROM umkm_profiles WHERE id = $1',
      [existing.umkm_id]
    );
    const profile = profileRes.rows[0];

    const finalPlafon = requestedPlafon ?? Number(existing.requested_plafon);
    const finalTenor = requestedTenor ?? Number(existing.requested_tenor);

    // Kalkulasi ulang deterministik di PostgreSQL setelah reklasifikasi/perubahan plafon
    const sqlStart = Date.now();
    const evalRes = await client.query(
      'SELECT * FROM fn_evaluate_kur_readiness($1, $2, $3)',
      [existing.umkm_id, finalPlafon, finalTenor]
    );
    const evaluation = evalRes.rows[0];
    const sqlLatency = Date.now() - sqlStart;

    const narrativeResult = await generateAuditNarrativeWithAI({
      evaluation,
      flaggedTransactions: [],
      stage: 'APPROVED',
    });
    logAiInvocation({
      featureKey: 'audit_narrative_approved',
      source: narrativeResult.source,
      fallbackReason: narrativeResult.fallback_reason,
      latencyMs: narrativeResult.latency_ms,
    });

    const updatedRes = await client.query(
      `UPDATE kur_audit_proposals
       SET status = 'APPROVED',
           requested_plafon = $2,
           requested_tenor = $3,
           readiness_score = $4,
           dsr_percent = $5,
           monthly_installment = $6,
           monthly_net_profit = $7,
           total_income = $8,
           total_expense = $9,
           total_prive = $10,
           prive_ratio_percent = $11,
           recommended_plafon = $12,
           recommended_tenor = $13,
           flagged_count = $14,
           ai_narrative = $15,
           narrative_source = $16,
           approved_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        proposalId,
        evaluation.requested_plafon,
        evaluation.requested_tenor,
        evaluation.readiness_score,
        evaluation.dsr_percent,
        evaluation.monthly_installment,
        evaluation.monthly_net_profit,
        evaluation.total_income,
        evaluation.total_expense,
        evaluation.total_prive,
        evaluation.prive_ratio_percent,
        evaluation.recommended_plafon,
        evaluation.recommended_tenor,
        evaluation.unreviewed_flagged_count,
        narrativeResult.narrative,
        narrativeResult.source,
      ]
    );
    const approvedProposal = updatedRes.rows[0];

    await insertAuditLog(client, {
      proposalId,
      stepName: 'SQL_RECALCULATION',
      stepStatus: 'COMPLETED',
      source: 'SQL',
      latencyMs: sqlLatency,
      payload: {
        previous_score: Number(existing.readiness_score),
        updated_score: Number(evaluation.readiness_score),
        updated_dsr_percent: Number(evaluation.dsr_percent),
        unreviewed_flagged_count: Number(evaluation.unreviewed_flagged_count),
      },
    });

    await insertAuditLog(client, {
      proposalId,
      stepName: 'FINAL_NARRATIVE_GENERATION',
      stepStatus: narrativeResult.source === 'RULE_FALLBACK' ? 'FALLBACK' : 'COMPLETED',
      source: narrativeResult.source,
      latencyMs: narrativeResult.latency_ms,
      payload: {
        fallback_reason: narrativeResult.fallback_reason,
      },
    });

    await insertAuditLog(client, {
      proposalId,
      stepName: 'HUMAN_APPROVED',
      stepStatus: 'COMPLETED',
      source: 'HUMAN',
      latencyMs: 0,
      payload: {
        approved_at: approvedProposal.approved_at,
        final_plafon: Number(approvedProposal.requested_plafon),
        final_tenor: Number(approvedProposal.requested_tenor),
      },
    });

    const allLogsRes = await client.query(
      'SELECT * FROM agent_audit_logs WHERE proposal_id = $1 ORDER BY created_at ASC, id ASC',
      [proposalId]
    );

    return {
      proposal: approvedProposal,
      evaluation,
      dossier: buildDossierPayload(profile, approvedProposal),
      audit_logs: allLogsRes.rows,
    };
  });
}

export { buildDossierPayload };
