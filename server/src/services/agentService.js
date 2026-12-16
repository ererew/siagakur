import { query } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';
import { buildDossierPayload } from '../agent/kurOrchestrator.js';

export async function listProposals(umkmId = 1) {
  const result = await query(
    `SELECT * FROM kur_audit_proposals
     WHERE umkm_id = $1
     ORDER BY created_at DESC, id DESC`,
    [umkmId]
  );
  return result.rows;
}

export async function getProposalById(proposalId) {
  const proposalRes = await query(
    'SELECT * FROM kur_audit_proposals WHERE id = $1',
    [proposalId]
  );
  if (proposalRes.rows.length === 0) {
    throw new AppError(`Audit proposal ${proposalId} not found`, 404);
  }
  const proposal = proposalRes.rows[0];

  const profileRes = await query('SELECT * FROM umkm_profiles WHERE id = $1', [
    proposal.umkm_id,
  ]);
  const profile = profileRes.rows[0];

  const logsRes = await query(
    'SELECT * FROM agent_audit_logs WHERE proposal_id = $1 ORDER BY created_at ASC, id ASC',
    [proposalId]
  );

  return {
    proposal,
    audit_logs: logsRes.rows,
    dossier: buildDossierPayload(profile, proposal),
  };
}
