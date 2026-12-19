import { query } from '../lib/db.js';
import { env } from '../lib/env.js';
import { AppError } from '../lib/errorHandler.js';
import { logUserActivity } from './telemetryService.js';

const ASSIGNABLE_ROLES = new Set(['UMKM_OWNER', 'PEMBINA_UMKM', 'BANK_ANALYST']);

export async function listUsersForAdmin() {
  const res = await query(
    `SELECT
       u.id,
       u.email,
       u.full_name,
       u.role,
       u.organization_name,
       u.created_at,
       p.id AS umkm_id,
       p.business_name,
       p.district
     FROM users u
     LEFT JOIN LATERAL (
       SELECT id, business_name, district
       FROM umkm_profiles
       WHERE user_id = u.id
       ORDER BY id ASC
       LIMIT 1
     ) p ON TRUE
     ORDER BY
       CASE u.role
         WHEN 'SUPER_ADMIN' THEN 1
         WHEN 'PEMBINA_UMKM' THEN 2
         WHEN 'BANK_ANALYST' THEN 3
         ELSE 4
       END,
       u.id ASC`
  );
  return res.rows;
}

export async function updateUserRoleByAdmin(targetUserId, nextRole, adminUser) {
  const normalizedRole = String(nextRole || '').trim().toUpperCase();
  if (!ASSIGNABLE_ROLES.has(normalizedRole)) {
    throw new AppError(
      'Peran hanya dapat diubah ke UMKM_OWNER, PEMBINA_UMKM, atau BANK_ANALYST. Peran SUPER_ADMIN hanya dapat diatur melalui database langsung.',
      400
    );
  }

  const targetRes = await query('SELECT id, email, full_name, role FROM users WHERE id = $1', [
    targetUserId,
  ]);
  if (targetRes.rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  const target = targetRes.rows[0];
  if (target.role === 'SUPER_ADMIN') {
    throw new AppError(
      'Akun SUPER_ADMIN dikunci dan tidak dapat diubah perannya melalui aplikasi.',
      403
    );
  }

  const updatedRes = await query(
    `UPDATE users
     SET role = $2,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, email, full_name, role, organization_name, updated_at`,
    [targetUserId, normalizedRole]
  );

  logUserActivity({
    userId: adminUser?.id || null,
    actorName: adminUser?.organization_name || adminUser?.full_name || 'Administrator',
    actorRole: 'SUPER_ADMIN',
    actionType: 'CHANGE_USER_ROLE',
    actionDetail: `Mengubah peran akun ${target.email} dari ${target.role} menjadi ${normalizedRole}`,
  });

  return updatedRes.rows[0];
}

const PERMISSION_MATRIX = [
  {
    route: '/workspace',
    description: 'Ruang kerja UMKM untuk pembukuan kas, verifikasi berkas, simulasi KUR, pajak, dan izin bank',
    roles: ['UMKM_OWNER', 'SUPER_ADMIN'],
  },
  {
    route: '/pembina',
    description: 'Ringkasan kelayakan KUR per kecamatan dan tren keaktifan bulanan',
    roles: ['PEMBINA_UMKM', 'BANK_ANALYST', 'SUPER_ADMIN'],
  },
  {
    route: '/pembina/prioritas',
    description: 'Daftar prioritas pendampingan UMKM binaan',
    roles: ['PEMBINA_UMKM', 'SUPER_ADMIN'],
  },
  {
    route: '/pembina/aktivitas',
    description: 'Pemantauan aktivitas harian pengguna di seluruh portal',
    roles: ['PEMBINA_UMKM', 'SUPER_ADMIN'],
  },
  {
    route: '/bank',
    description: 'Peninjauan berkas pengajuan KUR dari UMKM yang memberi izin akses',
    roles: ['BANK_ANALYST', 'SUPER_ADMIN'],
  },
  {
    route: '/admin/pengguna',
    description: 'Pengelolaan akun dan pengaturan peran pengguna',
    roles: ['SUPER_ADMIN'],
  },
  {
    route: '/admin/sistem',
    description: 'Pemantauan kesehatan sistem, penggunaan layanan AI, dan catatan gangguan',
    roles: ['SUPER_ADMIN'],
  },
];

export async function getSystemObservability() {
  const [countsRes, aiStatsRes, errorsRes] = await Promise.all([
    query(
      `SELECT
         (SELECT COUNT(*)::INTEGER FROM users) AS total_users,
         (SELECT COUNT(*)::INTEGER FROM umkm_profiles) AS total_umkm,
         (SELECT COUNT(*)::INTEGER FROM transactions) AS total_transactions,
         (SELECT COUNT(*)::INTEGER FROM kur_audit_proposals) AS total_proposals,
         pg_database_size(current_database())::BIGINT AS db_size_bytes,
         pg_size_pretty(pg_database_size(current_database())) AS db_size_pretty`
    ),
    query(
      `SELECT
         feature_key,
         COUNT(*) FILTER (WHERE source = 'GROQ')::INTEGER AS groq_count,
         COUNT(*) FILTER (WHERE source = 'RULE_FALLBACK')::INTEGER AS fallback_count,
         COUNT(*)::INTEGER AS total_count,
         COALESCE(ROUND(AVG(latency_ms))::INTEGER, 0) AS avg_latency_ms
       FROM ai_invocation_logs
       WHERE created_at >= NOW() - INTERVAL '7 days'
       GROUP BY feature_key
       ORDER BY feature_key ASC`
    ),
    query(
      `SELECT id, route_path, status_code, error_message, created_at
       FROM system_error_logs
       ORDER BY created_at DESC, id DESC
       LIMIT 15`
    ),
  ]);

  const metrics = countsRes.rows[0];

  return {
    metrics: {
      total_users: metrics.total_users,
      total_umkm: metrics.total_umkm,
      total_transactions: metrics.total_transactions,
      total_proposals: metrics.total_proposals,
      db_size_bytes: Number(metrics.db_size_bytes),
      db_size_pretty: metrics.db_size_pretty,
      db_status: 'CONNECTED',
      ai_active_mode: env.groqApiKey ? 'GROQ' : 'RULE_FALLBACK',
      groq_model: env.groqModel,
      groq_timeout_ms: env.groqTimeoutMs,
    },
    ai_usage_7d: aiStatsRes.rows,
    recent_errors: errorsRes.rows,
    permission_matrix: PERMISSION_MATRIX,
  };
}
