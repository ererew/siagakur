import { query, withTransaction } from '../lib/db.js';
import { env } from '../lib/env.js';
import { AppError } from '../lib/errorHandler.js';
import { hashPassword, signJwt, verifyPassword } from '../lib/security.js';
import { logUserActivity } from './telemetryService.js';

function sanitizeUser(row) {
  return {
    id: Number(row.id),
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    organization_name: row.organization_name,
    created_at: row.created_at,
  };
}

async function fetchUserProfiles(userId, role) {
  if (role !== 'UMKM_OWNER') {
    return [];
  }
  const res = await query(
    `SELECT id, business_name, owner_name, sector, district, bank_consent, target_plafon, target_tenor
     FROM umkm_profiles
     WHERE user_id = $1
     ORDER BY id ASC`,
    [userId]
  );
  return res.rows;
}

export async function loginUser({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new AppError('Email dan password wajib diisi.', 400);
  }

  const userRes = await query('SELECT * FROM users WHERE LOWER(email) = $1 LIMIT 1', [
    normalizedEmail,
  ]);
  if (userRes.rows.length === 0) {
    throw new AppError('Email atau password tidak sesuai.', 401);
  }

  const userRow = userRes.rows[0];
  const valid = verifyPassword(String(password), userRow.password_hash);
  if (!valid) {
    throw new AppError('Email atau password tidak sesuai.', 401);
  }

  const user = sanitizeUser(userRow);
  const profiles = await fetchUserProfiles(user.id, user.role);
  const token = signJwt(
    {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      organization_name: user.organization_name,
    },
    env.jwtSecret
  );

  logUserActivity({
    userId: user.id,
    actorName: user.organization_name || user.full_name,
    actorRole: user.role,
    actionType: 'LOGIN',
    actionDetail: 'Masuk ke portal SiagaKur',
  });

  return { token, user, profiles };
}

export async function registerUmkmUser({
  full_name,
  email,
  password,
  business_name,
  sector,
  district = 'Coblong',
  target_plafon = 20000000,
  target_tenor = 24,
}) {
  const cleanedName = String(full_name || '').trim();
  const cleanedEmail = String(email || '').trim().toLowerCase();
  const cleanedBusiness = String(business_name || '').trim();
  const cleanedSector = String(sector || '').trim();
  const cleanedDistrict = String(district || 'Coblong').trim();
  const numericPlafon = Number(target_plafon || 20000000);
  const numericTenor = Number.parseInt(String(target_tenor || 24), 10);

  if (!cleanedName || cleanedName.length > 120) {
    throw new AppError('Nama lengkap pemilik wajib diisi (maksimal 120 karakter).', 400);
  }
  if (!cleanedEmail || !cleanedEmail.includes('@') || cleanedEmail.length > 160) {
    throw new AppError('Format email tidak valid.', 400);
  }
  if (!password || String(password).length < 6) {
    throw new AppError('Password minimal 6 karakter.', 400);
  }
  if (!cleanedBusiness || cleanedBusiness.length > 150) {
    throw new AppError('Nama usaha wajib diisi (maksimal 150 karakter).', 400);
  }
  if (!cleanedSector || cleanedSector.length > 100) {
    throw new AppError('Sektor usaha wajib diisi (maksimal 100 karakter).', 400);
  }
  if (!Number.isFinite(numericPlafon) || numericPlafon <= 0) {
    throw new AppError('Target plafon KUR harus lebih dari Rp 0.', 400);
  }
  if (!Number.isInteger(numericTenor) || numericTenor < 6 || numericTenor > 60) {
    throw new AppError('Target tenor KUR harus antara 6 sampai 60 bulan.', 400);
  }

  return withTransaction(async (client) => {
    const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = $1', [
      cleanedEmail,
    ]);
    if (existing.rows.length > 0) {
      throw new AppError('Email tersebut sudah terdaftar. Silakan masuk menggunakan akun Anda.', 409);
    }

    const passwordHash = hashPassword(String(password));
    const userInsert = await client.query(
      `INSERT INTO users (email, password_hash, full_name, role, organization_name)
       VALUES ($1, $2, $3, 'UMKM_OWNER', $4)
       RETURNING *`,
      [cleanedEmail, passwordHash, cleanedName, cleanedBusiness]
    );
    const user = sanitizeUser(userInsert.rows[0]);

    const profileInsert = await client.query(
      `INSERT INTO umkm_profiles (
         user_id, business_name, owner_name, sector, district, target_plafon, target_tenor
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, business_name, owner_name, sector, district, bank_consent, target_plafon, target_tenor`,
      [
        user.id,
        cleanedBusiness,
        cleanedName,
        cleanedSector,
        cleanedDistrict.slice(0, 80),
        numericPlafon,
        numericTenor,
      ]
    );

    const token = signJwt(
      {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        organization_name: user.organization_name,
      },
      env.jwtSecret
    );

    logUserActivity({
      userId: user.id,
      actorName: cleanedBusiness,
      actorRole: 'UMKM_OWNER',
      actionType: 'REGISTER',
      actionDetail: `Mendaftarkan akun UMKM baru (${cleanedSector}, Kec. ${cleanedDistrict})`,
    });

    return {
      token,
      user,
      profiles: profileInsert.rows,
    };
  });
}

export async function getCurrentSession(userId) {
  const res = await query('SELECT * FROM users WHERE id = $1', [userId]);
  if (res.rows.length === 0) {
    throw new AppError('Akun pengguna tidak ditemukan.', 404);
  }
  const user = sanitizeUser(res.rows[0]);
  const profiles = await fetchUserProfiles(user.id, user.role);
  return { user, profiles };
}

const DEMO_ACCOUNT_HINTS = {
  'sari.katering@siagakur.id': 'Profil utama uji coba: 15 transaksi, 4 transaksi pribadi/perlu ditinjau sebelum persetujuan berkas.',
  'rahmat.sembako@siagakur.id': 'Sudah menyalakan Bank Consent dan disetujui analis bank (DISETUJUI_BANK)',
  'rina.batik@siagakur.id': 'Omzet tahunan di atas Rp 500 juta untuk uji estimasi PPh Final UMKM 0,5%',
  'reza.kopi@siagakur.id': 'Kedai aktif harian dengan 3 transaksi prive yang perlu pendampingan',
  'usaha.baru@siagakur.id': 'Akun baru daftar dengan 2 transaksi awal (uji tampilan Belum Siap)',
  'pembina@siagakur.id': 'Portal agregat kelayakan per kecamatan, prioritas binaan, dan log aktivitas',
  'analis.bank@siagakur.id': 'Portal review pengajuan KUR khusus UMKM yang menyalakan Bank Consent',
  'admin@siagakur.id': 'Akses penuh seluruh portal, kelola peran akun, dan observabilitas sistem',
};

export async function listDemoAccounts() {
  const res = await query(
    `SELECT
       u.id,
       u.email,
       u.full_name,
       u.role,
       u.organization_name,
       p.id AS umkm_id,
       p.business_name,
       p.sector,
       p.district,
       p.bank_consent
     FROM users u
     LEFT JOIN LATERAL (
       SELECT id, business_name, sector, district, bank_consent
       FROM umkm_profiles
       WHERE user_id = u.id
       ORDER BY id ASC
       LIMIT 1
     ) p ON TRUE
     WHERE u.email LIKE '%@siagakur.id'
     ORDER BY
       CASE u.role
         WHEN 'UMKM_OWNER' THEN 1
         WHEN 'PEMBINA_UMKM' THEN 2
         WHEN 'BANK_ANALYST' THEN 3
         WHEN 'SUPER_ADMIN' THEN 4
         ELSE 5
       END,
       u.id ASC`
  );

  return res.rows.map((row) => ({
    ...row,
    demo_hint: DEMO_ACCOUNT_HINTS[row.email] || 'Akun ekosistem SiagaKur',
  }));
}
