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
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
    sign: '+',
  },
  EXPENSE: {
    label: 'Beban Usaha',
    badgeClass: 'bg-[#E6EDF6] text-[#1E3E72] ring-1 ring-[#C2D1E3]',
    sign: '-',
  },
  PRIVE: {
    label: 'Prive (Pribadi)',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] ring-1 ring-[#F5B5B5]',
    sign: '-',
  },
};

export const READINESS_GRADE_META = {
  SANGAT_SIAP: {
    label: 'Sangat Siap KUR',
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
    lightBadgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
  },
  SIAP: {
    label: 'Siap KUR',
    badgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
    lightBadgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
  },
  PERLU_PERBAIKAN: {
    label: 'Perlu Perbaikan',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F5D08A]',
    lightBadgeClass: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F5D08A]',
  },
  BELUM_SIAP: {
    label: 'Belum Siap',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] ring-1 ring-[#F5B5B5]',
    lightBadgeClass: 'bg-[#FEE2E2] text-[#B91C1C] ring-1 ring-[#F5B5B5]',
  },
};

export const PROPOSAL_STATUS_META = {
  PENDING_HUMAN: {
    label: 'Menunggu Persetujuan Pemilik',
    shortLabel: 'Menunggu Persetujuan',
    technicalCode: 'PENDING_HUMAN',
    badgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
  },
  APPROVED: {
    label: 'Disetujui Pemilik Usaha',
    shortLabel: 'Disetujui',
    technicalCode: 'APPROVED',
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
  },
  REJECTED: {
    label: 'Ditolak',
    shortLabel: 'Ditolak',
    technicalCode: 'REJECTED',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] ring-1 ring-[#F5B5B5]',
  },
};

export const SOURCE_META = {
  GROQ: {
    label: 'AI Aktif',
    technicalLabel: 'GROQ',
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
  },
  RULE_FALLBACK: {
    label: 'Mode: Otomatis',
    technicalLabel: 'RULE_FALLBACK',
    badgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
  },
  SQL: {
    label: 'Hitung Otomatis',
    technicalLabel: 'SQL',
    badgeClass: 'bg-[#E6EDF6] text-[#102341] ring-1 ring-[#C2D1E3]',
  },
  HUMAN: {
    label: 'Pemilik Usaha',
    technicalLabel: 'HUMAN',
    badgeClass: 'bg-[#1E3E72] text-[#FFFFFF]',
  },
  SYSTEM: {
    label: 'Sistem',
    technicalLabel: 'SYSTEM',
    badgeClass: 'bg-[#E6EDF6] text-[#4F6482] ring-1 ring-[#C2D1E3]',
  },
};

export const ROLE_META = {
  UMKM_OWNER: {
    label: 'Pemilik UMKM',
    shortLabel: 'UMKM',
    badgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
  },
  PEMBINA_UMKM: {
    label: 'Pembina UMKM (Dinas)',
    shortLabel: 'Pembina UMKM',
    badgeClass: 'bg-[#E4EEF8] text-[#102341] ring-1 ring-[#B4C4D8]',
  },
  BANK_ANALYST: {
    label: 'Mitra Bank KUR',
    shortLabel: 'Mitra Bank',
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
  },
  SUPER_ADMIN: {
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    badgeClass: 'bg-[#1E3E72] text-[#FFFFFF]',
  },
};

export const BANK_REVIEW_META = {
  MENUNGGU_REVIEW: {
    label: 'Menunggu Review Bank',
    badgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
  },
  DISETUJUI_BANK: {
    label: 'Disetujui Mitra Bank',
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
  },
  PERLU_REVISI: {
    label: 'Perlu Revisi Berkas',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F5D08A]',
  },
  DITOLAK_BANK: {
    label: 'Belum Disetujui Bank',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] ring-1 ring-[#F5B5B5]',
  },
};

export const PRIORITY_META = {
  TINGGI: {
    label: 'Prioritas Tinggi',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] ring-1 ring-[#F5B5B5]',
  },
  SEDANG: {
    label: 'Prioritas Sedang',
    badgeClass: 'bg-[#DCE5F0] text-[#1E3E72] ring-1 ring-[#B4C4D8]',
  },
  RENDAH: {
    label: 'Prioritas Rendah',
    badgeClass: 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]',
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
