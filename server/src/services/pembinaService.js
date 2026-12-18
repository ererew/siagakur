import { query } from '../lib/db.js';

export async function getPembinaAggregate() {
  const res = await query('SELECT fn_pembina_aggregate_stats() AS stats');
  const stats = res.rows[0]?.stats || {
    total_umkm: 0,
    avg_score: 0,
    ready_count: 0,
    ready_percent: 0,
    approved_dossier_count: 0,
    consented_bank_count: 0,
    by_district: [],
    monthly_active: [],
  };

  const districts = Array.isArray(stats.by_district) ? stats.by_district : [];
  const weakest =
    districts.length > 0
      ? [...districts].sort((a, b) => Number(a.avg_score) - Number(b.avg_score))[0]
      : null;

  const summaryNote =
    stats.total_umkm === 0
      ? 'Belum ada profil UMKM yang terdaftar di wilayah binaan.'
      : weakest
        ? `${stats.total_umkm} profil UMKM terhubung dengan skor kesiapan rata-rata ${stats.avg_score}/100 (${stats.ready_percent}% sudah berstatus Siap KUR). Kecamatan ${weakest.district} memiliki skor rata-rata terendah (${weakest.avg_score}/100) sehingga paling membutuhkan pendampingan pembukuan.`
        : `${stats.total_umkm} profil UMKM terhubung dengan skor kesiapan rata-rata ${stats.avg_score}/100.`;

  return {
    ...stats,
    summary_note: summaryNote,
  };
}

export async function getPembinaPriorities({ district = '', grade = '' } = {}) {
  const params = [];
  const clauses = [];

  if (district && district !== 'ALL') {
    params.push(String(district).trim());
    clauses.push(`p.district = $${params.length}`);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const res = await query(
    `SELECT
       p.id,
       p.business_name,
       p.owner_name,
       p.sector,
       p.district,
       p.has_nib,
       p.has_pirt,
       p.has_halal,
       p.bank_consent,
       p.updated_at,
       e.readiness_score,
       e.readiness_grade,
       e.dsr_percent,
       e.months_recorded,
       e.total_transactions,
       e.unreviewed_flagged_count,
       e.legal_completeness_count,
       e.monthly_net_profit,
       (SELECT MAX(t.tx_date) FROM transactions t WHERE t.umkm_id = p.id) AS last_tx_date,
       (SELECT kp.status FROM kur_audit_proposals kp WHERE kp.umkm_id = p.id ORDER BY kp.created_at DESC, kp.id DESC LIMIT 1) AS latest_proposal_status
     FROM umkm_profiles p
     CROSS JOIN LATERAL fn_evaluate_kur_readiness(p.id) e
     ${whereClause}`,
    params
  );

  let items = res.rows.map((row) => {
    const score = Number(row.readiness_score);
    const flagged = Number(row.unreviewed_flagged_count);
    let priority = 'RENDAH';
    let priorityReason = 'Pembukuan rapi dan indikator kelayakan KUR sudah sehat.';

    if (score < 55 || Number(row.total_transactions) < 5) {
      priority = 'TINGGI';
      priorityReason =
        Number(row.total_transactions) < 5
          ? 'Riwayat pencatatan transaksi masih sangat sedikit dan butuh pendampingan awal.'
          : 'Skor kesiapan di bawah 55/100; perlu perbaikan kapasitas arus kas dan DSR.';
    } else if (score < 80 || flagged > 0 || Number(row.legal_completeness_count) < 2) {
      priority = 'SEDANG';
      priorityReason =
        flagged > 0
          ? `Terdapat ${flagged} transaksi prive/anomali yang belum diverifikasi pemilik usaha.`
          : 'Skor layak namun kelengkapan sertifikasi atau rasio cicilan masih dapat dioptimalkan.';
    }

    return {
      ...row,
      readiness_score: score,
      unreviewed_flagged_count: flagged,
      legal_completeness_count: Number(row.legal_completeness_count),
      priority,
      priority_reason: priorityReason,
    };
  });

  if (grade && grade !== 'ALL') {
    if (grade === 'LAYAK') {
      items = items.filter((item) => item.readiness_score >= 65);
    } else if (grade === 'PERLU_PENDAMPINGAN') {
      items = items.filter((item) => item.readiness_score < 65);
    } else {
      items = items.filter((item) => item.readiness_grade === grade);
    }
  }

  const priorityRank = { TINGGI: 1, SEDANG: 2, RENDAH: 3 };
  items.sort((a, b) => {
    const rankDiff = (priorityRank[a.priority] || 9) - (priorityRank[b.priority] || 9);
    if (rankDiff !== 0) return rankDiff;
    return a.readiness_score - b.readiness_score;
  });

  const districtsRes = await query(
    'SELECT DISTINCT district FROM umkm_profiles ORDER BY district ASC'
  );

  return {
    items,
    districts: districtsRes.rows.map((r) => r.district),
  };
}

export async function getPembinaActivities() {
  const [kpiRes, todayActionsRes, roleDistRes, feedRes] = await Promise.all([
    query(
      `SELECT
         COUNT(DISTINCT COALESCE(user_id::TEXT, actor_name)) FILTER (
           WHERE created_at >= NOW() - INTERVAL '24 hours'
         )::INTEGER AS active_users_24h,
         COUNT(*) FILTER (
           WHERE created_at >= DATE_TRUNC('day', NOW())
         )::INTEGER AS actions_today
       FROM user_activity_logs`
    ),
    query(
      `SELECT action_type, COUNT(*)::INTEGER AS count
       FROM user_activity_logs
       WHERE created_at >= DATE_TRUNC('day', NOW())
       GROUP BY action_type
       ORDER BY count DESC, action_type ASC`
    ),
    query(
      `SELECT actor_role, COUNT(*)::INTEGER AS count
       FROM user_activity_logs
       WHERE created_at >= NOW() - INTERVAL '30 days'
       GROUP BY actor_role
       ORDER BY count DESC, actor_role ASC`
    ),
    query(
      `SELECT id, user_id, actor_name, actor_role, action_type, action_detail, created_at
       FROM user_activity_logs
       ORDER BY created_at DESC, id DESC
       LIMIT 35`
    ),
  ]);

  return {
    active_users_24h: kpiRes.rows[0]?.active_users_24h || 0,
    actions_today: kpiRes.rows[0]?.actions_today || 0,
    today_breakdown: todayActionsRes.rows,
    role_distribution_30d: roleDistRes.rows,
    recent_activities: feedRes.rows,
  };
}
