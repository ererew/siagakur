const idrFormatter = new Intl.NumberFormat('id-ID');

export function formatIdr(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  const sign = num < 0 ? '-' : '';
  return `${sign}Rp ${idrFormatter.format(Math.round(Math.abs(num)))}`;
}

export function formatIdrParts(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) {
    return { sign: '', currency: 'Rp', amount: '0' };
  }
  return {
    sign: num < 0 ? '-' : '',
    currency: 'Rp',
    amount: idrFormatter.format(Math.round(Math.abs(num))),
  };
}

export function formatPercent(value, digits = 2) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '0,00%';
  return `${num.toFixed(digits).replace('.', ',')}%`;
}

export function formatDateId(dateValue) {
  if (!dateValue) return '-';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTimeId(isoString) {
  if (!isoString) return '-';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function formatRelativeTimeId(isoString) {
  if (!isoString) return '-';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString);
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'Kemarin';
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return formatDateId(isoString);
}

export const TX_TYPE_META = {
  INCOME: {
    label: 'Pemasukan',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
    sign: '+',
  },
  EXPENSE: {
    label: 'Beban Usaha',
    badgeClass: 'bg-[#10223F] text-[#EEF1F6] ring-1 ring-[#27406B]',
    sign: '-',
  },
  PRIVE: {
    label: 'Prive (Pribadi)',
    badgeClass: 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30',
    sign: '-',
  },
};

export const READINESS_GRADE_META = {
  SANGAT_SIAP: {
    label: 'Sangat Siap KUR',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
    lightBadgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
  },
  SIAP: {
    label: 'Siap KUR',
    badgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
    lightBadgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
  },
  PERLU_PERBAIKAN: {
    label: 'Perlu Perbaikan',
    badgeClass: 'bg-[#3B2B10] text-[#FCD34D] ring-1 ring-[#FCD34D]/30',
    lightBadgeClass: 'bg-[#3B2B10] text-[#FCD34D] ring-1 ring-[#FCD34D]/30',
  },
  BELUM_SIAP: {
    label: 'Belum Siap',
    badgeClass: 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30',
    lightBadgeClass: 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30',
  },
};

export const PROPOSAL_STATUS_META = {
  PENDING_HUMAN: {
    label: 'Menunggu Persetujuan Pemilik',
    shortLabel: 'Menunggu Persetujuan',
    technicalCode: 'PENDING_HUMAN',
    badgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
  },
  APPROVED: {
    label: 'Disetujui Pemilik Usaha',
    shortLabel: 'Disetujui',
    technicalCode: 'APPROVED',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
  },
  REJECTED: {
    label: 'Ditolak',
    shortLabel: 'Ditolak',
    technicalCode: 'REJECTED',
    badgeClass: 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30',
  },
};

export const SOURCE_META = {
  GROQ: {
    label: 'AI Aktif',
    technicalLabel: 'GROQ',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
  },
  RULE_FALLBACK: {
    label: 'Mode: Otomatis',
    technicalLabel: 'RULE_FALLBACK',
    badgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
  },
  SQL: {
    label: 'Hitung Otomatis',
    technicalLabel: 'SQL',
    badgeClass: 'bg-[#10223F] text-[#EEF1F6] ring-1 ring-[#27406B]',
  },
  HUMAN: {
    label: 'Pemilik Usaha',
    technicalLabel: 'HUMAN',
    badgeClass: 'bg-[#8FB4E3] text-[#0C1B33]',
  },
  SYSTEM: {
    label: 'Sistem',
    technicalLabel: 'SYSTEM',
    badgeClass: 'bg-[#10223F] text-[#8793A8] ring-1 ring-[#27406B]',
  },
};

export const ROLE_META = {
  UMKM_OWNER: {
    label: 'Pemilik UMKM',
    shortLabel: 'UMKM',
    badgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
  },
  PEMBINA_UMKM: {
    label: 'Pembina UMKM (Dinas)',
    shortLabel: 'Pembina UMKM',
    badgeClass: 'bg-[#1B3259] text-[#EEF1F6] ring-1 ring-[#8FB4E3]/25',
  },
  BANK_ANALYST: {
    label: 'Mitra Bank KUR',
    shortLabel: 'Mitra Bank',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
  },
  SUPER_ADMIN: {
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    badgeClass: 'bg-[#8FB4E3] text-[#0C1B33]',
  },
};

export const BANK_REVIEW_META = {
  MENUNGGU_REVIEW: {
    label: 'Menunggu Review Bank',
    badgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
  },
  DISETUJUI_BANK: {
    label: 'Disetujui Mitra Bank',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
  },
  PERLU_REVISI: {
    label: 'Perlu Revisi Berkas',
    badgeClass: 'bg-[#3B2B10] text-[#FCD34D] ring-1 ring-[#FCD34D]/30',
  },
  DITOLAK_BANK: {
    label: 'Belum Disetujui Bank',
    badgeClass: 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30',
  },
};

export const PRIORITY_META = {
  TINGGI: {
    label: 'Prioritas Tinggi',
    badgeClass: 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30',
  },
  SEDANG: {
    label: 'Prioritas Sedang',
    badgeClass: 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/35',
  },
  RENDAH: {
    label: 'Prioritas Rendah',
    badgeClass: 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30',
  },
};

export const ACTION_TYPE_LABELS = {
  LOGIN: 'Masuk Portal',
  REGISTER: 'Daftar Akun Baru',
  CREATE_PROFILE: 'Tambah Profil Usaha',
  UPDATE_PROFILE: 'Perbarui Profil Usaha',
  TOGGLE_BANK_CONSENT: 'Ubah Izin Bank',
  CREATE_TRANSACTION: 'Catat Transaksi Kas',
  VERIFY_TRANSACTION: 'Verifikasi Transaksi Pemilik',
  RUN_AUDIT: 'Jalankan Audit KUR',
  APPROVE_DOSSIER: 'Setujui Dossier KUR',
  BANK_REVIEW: 'Keputusan Analis Bank',
  CHANGE_USER_ROLE: 'Ubah Peran Pengguna',
  VIEW_AGGREGATE: 'Tinjau Agregat Wilayah',
  SYSTEM_CHECK: 'Pemeriksaan Sistem',
};

export const AUDIT_STEP_LABELS = {
  SQL_EVALUATION: 'Evaluasi Keuangan Usaha',
  ANOMALY_CHECK: 'Deteksi Prive dan Anomali',
  NARRATIVE_GENERATION: 'Penyusunan Ringkasan Evaluasi',
  AWAITING_HUMAN_APPROVAL: 'Menunggu Persetujuan Pemilik',
  SQL_RECALCULATION: 'Perhitungan Ulang Kelayakan',
  FINAL_NARRATIVE_GENERATION: 'Finalisasi Ringkasan Dossier',
  HUMAN_APPROVED: 'Disetujui Pemilik Usaha',
};
