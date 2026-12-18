import { query } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';
import { logUserActivity } from './telemetryService.js';

const ALLOWED_BANK_STATUSES = new Set([
  'MENUNGGU_REVIEW',
  'DISETUJUI_BANK',
  'PERLU_REVISI',
  'DITOLAK_BANK',
]);

export async function listConsentedBankSubmissions() {
  const res = await query(
    `SELECT
       p.id AS umkm_id,
       p.business_name,
       p.owner_name,
       p.sector,
       p.district,
       p.phone,
       p.has_nib,
       p.has_pirt,
       p.has_halal,
       p.bank_consent,
       p.target_plafon,
       p.target_tenor,
       e.readiness_score,
       e.readiness_grade,
       e.dsr_percent,
       e.monthly_installment,
       e.monthly_net_profit,
       e.profit_margin_percent,
       e.prive_ratio_percent,
       e.months_recorded,
       e.recommended_plafon,
       e.recommended_tenor,
       e.legal_completeness_count,
       kp.id AS approved_proposal_id,
       kp.status AS proposal_status,
       kp.requested_plafon AS dossier_plafon,
       kp.requested_tenor AS dossier_tenor,
       kp.ai_narrative AS dossier_narrative,
       kp.narrative_source AS dossier_narrative_source,
       kp.approved_at AS dossier_approved_at,
       COALESCE(br.status, 'MENUNGGU_REVIEW') AS bank_status,
       br.reviewed_plafon,
       br.reviewed_tenor,
       br.reviewer_note,
       br.reviewed_at,
       u.full_name AS reviewer_name
     FROM umkm_profiles p
     CROSS JOIN LATERAL fn_evaluate_kur_readiness(p.id) e
     LEFT JOIN LATERAL (
       SELECT *
       FROM kur_audit_proposals
       WHERE umkm_id = p.id AND status = 'APPROVED'
       ORDER BY approved_at DESC NULLS LAST, id DESC
       LIMIT 1
     ) kp ON TRUE
     LEFT JOIN bank_reviews br ON br.umkm_id = p.id
     LEFT JOIN users u ON u.id = br.reviewed_by_user_id
     WHERE p.bank_consent = TRUE
     ORDER BY
       CASE COALESCE(br.status, 'MENUNGGU_REVIEW')
         WHEN 'MENUNGGU_REVIEW' THEN 1
         WHEN 'PERLU_REVISI' THEN 2
         WHEN 'DISETUJUI_BANK' THEN 3
         ELSE 4
       END,
       e.readiness_score DESC,
       p.id ASC`
  );

  const submissions = res.rows;
  const counts = {
    waiting_count: submissions.filter((s) => s.bank_status === 'MENUNGGU_REVIEW').length,
    approved_count: submissions.filter((s) => s.bank_status === 'DISETUJUI_BANK').length,
    revision_count: submissions.filter((s) => s.bank_status === 'PERLU_REVISI').length,
    rejected_count: submissions.filter((s) => s.bank_status === 'DITOLAK_BANK').length,
    consented_total: submissions.length,
  };

  const summaryNote =
    counts.consented_total === 0
      ? 'Belum ada UMKM yang mengaktifkan izin berbagi Dossier KUR ke mitra perbankan.'
      : `${counts.waiting_count} pengajuan menunggu verifikasi analis, ${counts.approved_count} telah disetujui bank, dari total ${counts.consented_total} UMKM yang memberikan izin akses (bank consent). Transaksi kas mentah tetap dirahasiakan.`;

  return {
    counts,
    summary_note: summaryNote,
    submissions,
  };
}

export async function submitBankReview(
  umkmId,
  { status, reviewed_plafon, reviewed_tenor, reviewer_note },
  reviewerUser
) {
  const normalizedStatus = String(status || '').trim().toUpperCase();
  if (!ALLOWED_BANK_STATUSES.has(normalizedStatus)) {
    throw new AppError('Status keputusan bank tidak valid.', 400);
  }

  const profileRes = await query(
    'SELECT id, business_name, bank_consent, target_plafon, target_tenor FROM umkm_profiles WHERE id = $1',
    [umkmId]
  );
  if (profileRes.rows.length === 0) {
    throw new AppError('Profil UMKM tidak ditemukan.', 404);
  }
  const profile = profileRes.rows[0];
  if (!profile.bank_consent) {
    throw new AppError(
      'Pemilik UMKM belum mengaktifkan izin berbagi berkas (bank consent) untuk usaha ini.',
      403
    );
  }

  const plafonVal =
    reviewed_plafon !== undefined && reviewed_plafon !== null && reviewed_plafon !== ''
      ? Number(reviewed_plafon)
      : Number(profile.target_plafon);
  const tenorVal =
    reviewed_tenor !== undefined && reviewed_tenor !== null && reviewed_tenor !== ''
      ? Number.parseInt(String(reviewed_tenor), 10)
      : Number(profile.target_tenor);

  if (!Number.isFinite(plafonVal) || plafonVal <= 0) {
    throw new AppError('Plafon hasil review harus angka positif.', 400);
  }
  if (!Number.isInteger(tenorVal) || tenorVal < 6 || tenorVal > 60) {
    throw new AppError('Tenor hasil review harus antara 6 sampai 60 bulan.', 400);
  }

  const cleanedNote = reviewer_note ? String(reviewer_note).trim().slice(0, 600) : null;

  const upsertRes = await query(
    `INSERT INTO bank_reviews (
       umkm_id, status, reviewed_plafon, reviewed_tenor, reviewer_note, reviewed_by_user_id, reviewed_at, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
     ON CONFLICT (umkm_id) DO UPDATE
       SET status = EXCLUDED.status,
           reviewed_plafon = EXCLUDED.reviewed_plafon,
           reviewed_tenor = EXCLUDED.reviewed_tenor,
           reviewer_note = EXCLUDED.reviewer_note,
           reviewed_by_user_id = EXCLUDED.reviewed_by_user_id,
           reviewed_at = NOW(),
           updated_at = NOW()
     RETURNING *`,
    [umkmId, normalizedStatus, plafonVal, tenorVal, cleanedNote, reviewerUser?.id || null]
  );

  logUserActivity({
    userId: reviewerUser?.id || null,
    actorName: reviewerUser?.organization_name || reviewerUser?.full_name || 'Analis Bank',
    actorRole: reviewerUser?.role || 'BANK_ANALYST',
    actionType: 'BANK_REVIEW',
    actionDetail: `Memperbarui keputusan KUR ${profile.business_name} menjadi ${normalizedStatus}`,
  });

  return upsertRes.rows[0];
}
