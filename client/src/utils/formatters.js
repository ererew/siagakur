const idrFormatter = new Intl.NumberFormat('id-ID');

export function formatIdr(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  const sign = num < 0 ? '-' : '';
  return `${sign}Rp ${idrFormatter.format(Math.round(Math.abs(num)))}`;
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

export const TX_TYPE_META = {
  INCOME: {
    label: 'Pemasukan',
    badgeClass: 'bg-[#E7F3EC] text-[#0B3D26] border border-[#0F5132]/30',
    sign: '+',
  },
  EXPENSE: {
    label: 'Beban Usaha',
    badgeClass: 'bg-[#F2EFE9] text-[#18221F] border border-[#8C857B]/50',
    sign: '-',
  },
  PRIVE: {
    label: 'Prive (Pribadi)',
    badgeClass: 'bg-[#FEE2E2] text-[#7F1D1D] border border-[#B91C1C]/40',
    sign: '-',
  },
};

export const READINESS_GRADE_META = {
  SANGAT_SIAP: {
    label: 'Sangat Siap KUR',
    badgeClass: 'bg-[#0F5132] text-[#FFFFFF]',
  },
  SIAP: {
    label: 'Siap KUR',
    badgeClass: 'bg-[#E7F3EC] text-[#0B3D26] border border-[#0F5132]/40',
  },
  PERLU_PERBAIKAN: {
    label: 'Perlu Perbaikan',
    badgeClass: 'bg-[#FEF3C7] text-[#78350F] border border-[#B45309]/40',
  },
  BELUM_SIAP: {
    label: 'Belum Siap',
    badgeClass: 'bg-[#FEE2E2] text-[#7F1D1D] border border-[#B91C1C]/40',
  },
};

export const PROPOSAL_STATUS_META = {
  PENDING_HUMAN: {
    label: 'PENDING_HUMAN: Menunggu Persetujuan Pemilik',
    shortLabel: 'PENDING_HUMAN',
    badgeClass: 'bg-[#FEF3C7] text-[#78350F] border border-[#B45309]',
  },
  APPROVED: {
    label: 'APPROVED: Disetujui Pemilik Usaha',
    shortLabel: 'APPROVED',
    badgeClass: 'bg-[#0F5132] text-[#FFFFFF]',
  },
  REJECTED: {
    label: 'REJECTED: Ditolak',
    shortLabel: 'REJECTED',
    badgeClass: 'bg-[#FEE2E2] text-[#7F1D1D] border border-[#B91C1C]',
  },
};

export const SOURCE_META = {
  GROQ: {
    label: 'GROQ',
    badgeClass: 'bg-[#E7F3EC] text-[#0B3D26] border border-[#0F5132]/30',
  },
  RULE_FALLBACK: {
    label: 'RULE_FALLBACK',
    badgeClass: 'bg-[#FEF3C7] text-[#78350F] border border-[#B45309]/40',
  },
  SQL: {
    label: 'SQL',
    badgeClass: 'bg-[#F2EFE9] text-[#18221F] border border-[#8C857B]/50',
  },
  HUMAN: {
    label: 'HUMAN',
    badgeClass: 'bg-[#0F5132] text-[#FFFFFF]',
  },
  SYSTEM: {
    label: 'SYSTEM',
    badgeClass: 'bg-[#F2EFE9] text-[#4A5550] border border-[#8C857B]/40',
  },
};

export const AUDIT_STEP_LABELS = {
  SQL_EVALUATION: 'Evaluasi Keuangan SQL',
  ANOMALY_CHECK: 'Deteksi Prive dan Anomali',
  NARRATIVE_GENERATION: 'Penyusunan Narasi Evaluasi',
  AWAITING_HUMAN_APPROVAL: 'Berhenti di Gerbang HITL',
  SQL_RECALCULATION: 'Kalkulasi Ulang Deterministik SQL',
  FINAL_NARRATIVE_GENERATION: 'Finalisasi Narasi Dossier',
  HUMAN_APPROVED: 'Persetujuan Eksplisit Pemilik Usaha',
};
