import { query } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';
import { buildDossierPayload } from '../agent/kurOrchestrator.js';
import { logUserActivity } from './telemetryService.js';

export async function listUmkmProfiles({ user = null } = {}) {
  const params = [];
  let whereSql = '';

  if (user && user.role === 'UMKM_OWNER') {
    params.push(user.id);
    whereSql = 'WHERE user_id = $1';
  }

  const res = await query(
    `SELECT
       id,
       user_id,
       business_name,
       owner_name,
       sector,
       district,
       address,
       phone,
       taxpayer_type,
       has_nib,
       has_pirt,
       has_halal,
       bank_consent,
       target_plafon,
       target_tenor,
       annual_interest_rate,
       created_at
     FROM umkm_profiles
     ${whereSql}
     ORDER BY id ASC`,
    params
  );
  return res.rows;
}

export async function createUmkmProfile(
  {
    business_name,
    owner_name,
    sector,
    district = 'Coblong',
    target_plafon,
    target_tenor,
    annual_interest_rate = 6.0,
  },
  actor = null
) {
  const res = await query(
    `INSERT INTO umkm_profiles (
       user_id,
       business_name,
       owner_name,
       sector,
       district,
       target_plafon,
       target_tenor,
       annual_interest_rate
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING
       id,
       user_id,
       business_name,
       owner_name,
       sector,
       district,
       address,
       phone,
       taxpayer_type,
       has_nib,
       has_pirt,
       has_halal,
       bank_consent,
       target_plafon,
       target_tenor,
       annual_interest_rate,
       created_at`,
    [
      actor?.role === 'UMKM_OWNER' ? actor.id : null,
      business_name,
      owner_name,
      sector,
      String(district || 'Coblong').trim().slice(0, 80),
      target_plafon,
      target_tenor,
      annual_interest_rate,
    ]
  );

  const created = res.rows[0];
  logUserActivity({
    userId: actor?.id || null,
    actorName: actor?.organization_name || actor?.full_name || owner_name,
    actorRole: actor?.role || 'UMKM_OWNER',
    actionType: 'CREATE_PROFILE',
    actionDetail: `Menambahkan profil usaha baru: ${business_name} (${sector})`,
  });

  return created;
}

function buildActionItems(profile, evaluation, latestProposal) {
  const actions = [];
  const flagged = Number(evaluation?.unreviewed_flagged_count || 0);
  const dsr = Number(evaluation?.dsr_percent || 0);
  const netProfit = Number(evaluation?.monthly_net_profit || 0);
  const months = Number(evaluation?.months_recorded || 0);
  const txCount = Number(evaluation?.total_transactions || 0);

  if (flagged > 0) {
    actions.push({
      id: 'verify-flagged',
      title: `Verifikasi ${flagged} transaksi prive atau anomali`,
      impact: `+${Math.min(15, flagged * 5)} poin tata kelola kas`,
      description: 'Konfirmasi atau reklasifikasi catatan meragukan agar laba usaha bersih dari pengeluaran pribadi.',
      target_tab: 'WORKSPACE',
      target_anchor: '#panel-hitl',
      cta_label: 'Tinjau Transaksi',
    });
  }

  if (dsr > 35 && netProfit > 0) {
    const potentialGain = Math.max(5, 35 - Number(evaluation?.score_dsr || 0));
    actions.push({
      id: 'optimize-dsr',
      title: 'Sesuaikan plafon atau tenor agar DSR <= 35%',
      impact: `Potensi +${potentialGain} poin kapasitas angsuran`,
      description: `Rasio cicilan saat ini ${dsr.toFixed(2)}%. Gunakan rekomendasi aman SQL agar cicilan sesuai laba bulanan.`,
      target_tab: 'WORKSPACE',
      target_anchor: '#panel-simulasi',
      cta_label: 'Atur Simulasi KUR',
    });
  }

  if (months < 3 || txCount < 10) {
    const potentialGain = Math.max(6, 20 - Number(evaluation?.score_consistency || 0));
    actions.push({
      id: 'add-transactions',
      title: 'Tambah riwayat pencatatan kas usaha rutin',
      impact: `+${potentialGain} poin konsistensi pembukuan`,
      description: `Saat ini tercatat ${txCount} transaksi dalam ${months} bulan. Minimal 10 transaksi di 3 bulan memperkuat skor.`,
      target_tab: 'WORKSPACE',
      target_anchor: '#panel-pembukuan',
      cta_label: 'Catat Kas Harian',
    });
  }

  const missingLegal = [];
  if (!profile.has_nib) missingLegal.push('NIB');
  if (!profile.has_pirt) missingLegal.push('P-IRT / Izin Edar');
  if (!profile.has_halal) missingLegal.push('Sertifikasi Halal');

  if (missingLegal.length > 0) {
    actions.push({
      id: 'complete-legality',
      title: `Lengkapi legalitas usaha (${missingLegal.slice(0, 2).join(', ')})`,
      impact: `${3 - missingLegal.length}/3 dokumen legalitas aktif`,
      description: 'Kelengkapan NIB dan sertifikasi usaha mempercepat verifikasi berkas oleh analis KUR mitra bank.',
      target_tab: 'PROFIL',
      target_anchor: null,
      cta_label: 'Lengkapi Profil',
    });
  }

  if (!latestProposal || latestProposal.status !== 'APPROVED') {
    actions.push({
      id: 'approve-hitl-dossier',
      title: 'Jalankan audit dan setujui Dossier KUR Siap-Bank',
      impact: 'Membuka kunci berkas resmi KUR',
      description: 'Selesaikan gerbang persetujuan pemilik usaha (PENDING_HUMAN ke APPROVED) untuk menerbitkan dossier.',
      target_tab: 'WORKSPACE',
      target_anchor: '#panel-hitl',
      cta_label: 'Jalankan Audit KUR',
    });
  } else if (!profile.bank_consent) {
    actions.push({
      id: 'enable-bank-consent',
      title: 'Aktifkan izin berbagi Dossier ke Mitra Bank',
      impact: 'Siap ditinjau analis KUR perbankan',
      description: 'Dossier Anda sudah APPROVED. Nyalakan izin akses agar analis bank dapat memverifikasi pengajuan.',
      target_tab: 'PROFIL',
      target_anchor: null,
      cta_label: 'Atur Izin Bank',
    });
  }

  return actions.slice(0, 3);
}

export async function getUmkmSummary(umkmId, plafon = null, tenor = null) {
  const profileRes = await query('SELECT * FROM umkm_profiles WHERE id = $1', [umkmId]);
  if (profileRes.rows.length === 0) {
    throw new AppError(`UMKM profile ${umkmId} not found`, 404);
  }
  const profile = profileRes.rows[0];

  const [evalRes, proposalRes, flaggedRes, trendRes, categoryRes, bankReviewRes] = await Promise.all([
    query('SELECT * FROM fn_evaluate_kur_readiness($1, $2, $3)', [umkmId, plafon, tenor]),
    query(
      `SELECT * FROM kur_audit_proposals
       WHERE umkm_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 1`,
      [umkmId]
    ),
    query(
      `SELECT id, raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, parse_source, reviewed_by_human
       FROM transactions
       WHERE umkm_id = $1 AND is_flagged = TRUE AND reviewed_by_human = FALSE
       ORDER BY tx_date DESC, id DESC`,
      [umkmId]
    ),
    query(
      `WITH monthly AS (
         SELECT
           DATE_TRUNC('month', tx_date) AS month_start,
           TO_CHAR(DATE_TRUNC('month', tx_date), 'YYYY-MM') AS month_key,
           TO_CHAR(DATE_TRUNC('month', tx_date), 'Mon YYYY') AS month_label,
           COALESCE(SUM(CASE WHEN tx_type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
           COALESCE(SUM(CASE WHEN tx_type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense,
           COALESCE(SUM(CASE WHEN tx_type = 'PRIVE' THEN amount ELSE 0 END), 0) AS prive,
           COUNT(*)::INTEGER AS tx_count
         FROM transactions
         WHERE umkm_id = $1
         GROUP BY DATE_TRUNC('month', tx_date)
         ORDER BY month_start DESC
         LIMIT 6
       )
       SELECT
         month_key,
         month_label,
         income,
         expense,
         prive,
         (income - expense) AS net_profit,
         tx_count
       FROM monthly
       ORDER BY month_start ASC`,
      [umkmId]
    ),
    query(
      `SELECT
         category,
         tx_type,
         COUNT(*)::INTEGER AS tx_count,
         COALESCE(SUM(amount), 0) AS total_amount
       FROM transactions
       WHERE umkm_id = $1
       GROUP BY category, tx_type
       ORDER BY total_amount DESC
       LIMIT 6`,
      [umkmId]
    ),
    query(
      `SELECT br.*, u.full_name AS reviewer_name
       FROM bank_reviews br
       LEFT JOIN users u ON u.id = br.reviewed_by_user_id
       WHERE br.umkm_id = $1
       LIMIT 1`,
      [umkmId]
    ),
  ]);

  const evaluation = evalRes.rows[0];
  const latestProposal = proposalRes.rows[0] || null;

  let auditLogs = [];
  if (latestProposal) {
    const logsRes = await query(
      'SELECT * FROM agent_audit_logs WHERE proposal_id = $1 ORDER BY created_at ASC, id ASC',
      [latestProposal.id]
    );
    auditLogs = logsRes.rows;
  }

  return {
    profile,
    evaluation,
    latest_proposal: latestProposal,
    audit_logs: auditLogs,
    flagged_transactions: flaggedRes.rows,
    monthly_trends: trendRes.rows,
    top_categories: categoryRes.rows,
    bank_review: bankReviewRes.rows[0] || null,
    action_items: buildActionItems(profile, evaluation, latestProposal),
    dossier: buildDossierPayload(profile, latestProposal),
  };
}

const ALLOWED_TAXPAYER_TYPES = new Set(['ORANG_PRIBADI', 'BADAN_USAHA']);

export async function updateUmkmSettings(umkmId, updates = {}, actor = null) {
  const existingRes = await query('SELECT * FROM umkm_profiles WHERE id = $1', [umkmId]);
  if (existingRes.rows.length === 0) {
    throw new AppError(`Profil UMKM #${umkmId} tidak ditemukan.`, 404);
  }
  const existing = existingRes.rows[0];

  if (
    actor &&
    actor.role === 'UMKM_OWNER' &&
    existing.user_id &&
    Number(existing.user_id) !== Number(actor.id)
  ) {
    throw new AppError('Anda tidak memiliki izin untuk mengubah profil UMKM milik akun lain.', 403);
  }

  const businessName =
    updates.business_name !== undefined
      ? String(updates.business_name).trim()
      : existing.business_name;
  const ownerName =
    updates.owner_name !== undefined ? String(updates.owner_name).trim() : existing.owner_name;
  const sector = updates.sector !== undefined ? String(updates.sector).trim() : existing.sector;
  const district =
    updates.district !== undefined ? String(updates.district).trim() : existing.district;
  const address =
    updates.address !== undefined ? String(updates.address).trim().slice(0, 250) : existing.address;
  const phone =
    updates.phone !== undefined ? String(updates.phone).trim().slice(0, 30) : existing.phone;
  const taxpayerType =
    updates.taxpayer_type !== undefined
      ? String(updates.taxpayer_type).trim().toUpperCase()
      : existing.taxpayer_type;
  const hasNib = updates.has_nib !== undefined ? Boolean(updates.has_nib) : existing.has_nib;
  const hasPirt = updates.has_pirt !== undefined ? Boolean(updates.has_pirt) : existing.has_pirt;
  const hasHalal = updates.has_halal !== undefined ? Boolean(updates.has_halal) : existing.has_halal;
  const bankConsent =
    updates.bank_consent !== undefined ? Boolean(updates.bank_consent) : existing.bank_consent;
  const targetPlafon =
    updates.target_plafon !== undefined
      ? Number(updates.target_plafon)
      : Number(existing.target_plafon);
  const targetTenor =
    updates.target_tenor !== undefined
      ? Number.parseInt(String(updates.target_tenor), 10)
      : Number(existing.target_tenor);

  if (!businessName || businessName.length > 150) {
    throw new AppError('Nama usaha wajib diisi (maksimal 150 karakter).', 400);
  }
  if (!ownerName || ownerName.length > 120) {
    throw new AppError('Nama pemilik wajib diisi (maksimal 120 karakter).', 400);
  }
  if (!sector || sector.length > 100) {
    throw new AppError('Sektor usaha wajib diisi (maksimal 100 karakter).', 400);
  }
  if (!district || district.length > 80) {
    throw new AppError('Kecamatan/wilayah usaha wajib diisi.', 400);
  }
  if (!ALLOWED_TAXPAYER_TYPES.has(taxpayerType)) {
    throw new AppError('Kategori wajib pajak harus ORANG_PRIBADI atau BADAN_USAHA.', 400);
  }
  if (!Number.isFinite(targetPlafon) || targetPlafon <= 0) {
    throw new AppError('Target plafon KUR harus lebih dari Rp 0.', 400);
  }
  if (!Number.isInteger(targetTenor) || targetTenor < 6 || targetTenor > 60) {
    throw new AppError('Target tenor KUR harus antara 6 sampai 60 bulan.', 400);
  }

  const updatedRes = await query(
    `UPDATE umkm_profiles
     SET business_name = $2,
         owner_name = $3,
         sector = $4,
         district = $5,
         address = $6,
         phone = $7,
         taxpayer_type = $8,
         has_nib = $9,
         has_pirt = $10,
         has_halal = $11,
         bank_consent = $12,
         target_plafon = $13,
         target_tenor = $14,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      umkmId,
      businessName,
      ownerName,
      sector,
      district,
      address,
      phone,
      taxpayerType,
      hasNib,
      hasPirt,
      hasHalal,
      bankConsent,
      targetPlafon,
      targetTenor,
    ]
  );

  const updatedProfile = updatedRes.rows[0];

  if (bankConsent) {
    await query(
      `INSERT INTO bank_reviews (umkm_id, status)
       VALUES ($1, 'MENUNGGU_REVIEW')
       ON CONFLICT (umkm_id) DO NOTHING`,
      [umkmId]
    );
  }

  const consentChanged = Boolean(existing.bank_consent) !== Boolean(bankConsent);
  logUserActivity({
    userId: actor?.id || existing.user_id || null,
    actorName: businessName,
    actorRole: actor?.role || 'UMKM_OWNER',
    actionType: consentChanged ? 'TOGGLE_BANK_CONSENT' : 'UPDATE_PROFILE',
    actionDetail: consentChanged
      ? bankConsent
        ? 'Mengaktifkan izin berbagi Dossier KUR ke Mitra Bank'
        : 'Menonaktifkan izin berbagi Dossier KUR ke Mitra Bank'
      : `Memperbarui profil usaha & legalitas (${district})`,
  });

  return updatedProfile;
}
