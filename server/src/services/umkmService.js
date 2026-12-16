import { query } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';
import { buildDossierPayload } from '../agent/kurOrchestrator.js';

export async function listUmkmProfiles() {
  const res = await query(
    `SELECT
       id,
       business_name,
       owner_name,
       sector,
       target_plafon,
       target_tenor,
       annual_interest_rate,
       created_at
     FROM umkm_profiles
     ORDER BY id ASC`
  );
  return res.rows;
}

export async function createUmkmProfile({
  business_name,
  owner_name,
  sector,
  target_plafon,
  target_tenor,
  annual_interest_rate = 6.0,
}) {
  const res = await query(
    `INSERT INTO umkm_profiles (
       business_name,
       owner_name,
       sector,
       target_plafon,
       target_tenor,
       annual_interest_rate
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING
       id,
       business_name,
       owner_name,
       sector,
       target_plafon,
       target_tenor,
       annual_interest_rate,
       created_at`,
    [business_name, owner_name, sector, target_plafon, target_tenor, annual_interest_rate]
  );
  return res.rows[0];
}

export async function getUmkmSummary(umkmId, plafon = null, tenor = null) {
  const profileRes = await query('SELECT * FROM umkm_profiles WHERE id = $1', [umkmId]);
  if (profileRes.rows.length === 0) {
    throw new AppError(`UMKM profile ${umkmId} not found`, 404);
  }
  const profile = profileRes.rows[0];

  const evalRes = await query(
    'SELECT * FROM fn_evaluate_kur_readiness($1, $2, $3)',
    [umkmId, plafon, tenor]
  );
  const evaluation = evalRes.rows[0];

  const proposalRes = await query(
    `SELECT * FROM kur_audit_proposals
     WHERE umkm_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    [umkmId]
  );
  const latestProposal = proposalRes.rows[0] || null;

  let auditLogs = [];
  if (latestProposal) {
    const logsRes = await query(
      'SELECT * FROM agent_audit_logs WHERE proposal_id = $1 ORDER BY created_at ASC, id ASC',
      [latestProposal.id]
    );
    auditLogs = logsRes.rows;
  }

  const flaggedRes = await query(
    `SELECT id, raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, parse_source, reviewed_by_human
     FROM transactions
     WHERE umkm_id = $1 AND is_flagged = TRUE AND reviewed_by_human = FALSE
     ORDER BY tx_date DESC, id DESC`,
    [umkmId]
  );

  return {
    profile,
    evaluation,
    latest_proposal: latestProposal,
    audit_logs: auditLogs,
    flagged_transactions: flaggedRes.rows,
    dossier: buildDossierPayload(profile, latestProposal),
  };
}
