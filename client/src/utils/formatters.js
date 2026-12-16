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

export const TX_TYPE_META = {
  INCOME: {
    label: 'Pemasukan',
    badgeClass: 'bg-[#DFF5E4] text-[#176B39]',
    sign: '+',
  },
  EXPENSE: {
    label: 'Beban Usaha',
    badgeClass: 'bg-[#EEF2F8] text-[#0B1220]',
    sign: '-',
  },
  PRIVE: {
    label: 'Prive (Pribadi)',
    badgeClass: 'bg-[#FDE7E5] text-[#C5221F]',
    sign: '-',
  },
};

export const READINESS_GRADE_META = {
  SANGAT_SIAP: {
    label: 'Sangat Siap KUR',
    badgeClass: 'bg-[#DFF5E4] text-[#176B39]',
  },
  SIAP: {
    label: 'Siap KUR',
    badgeClass: 'bg-[#FFFFFF] text-[#1257E3]',
  },
  PERLU_PERBAIKAN: {
    label: 'Perlu Perbaikan',
    badgeClass: 'bg-[#FDE7E5] text-[#C5221F]',
  },
  BELUM_SIAP: {
    label: 'Belum Siap',
    badgeClass: 'bg-[#FDE7E5] text-[#C5221F]',
  },
};

export const PROPOSAL_STATUS_META = {
  PENDING_HUMAN: {
    label: 'PENDING_HUMAN: Menunggu Persetujuan Pemilik',
    shortLabel: 'PENDING_HUMAN',
    badgeClass: 'bg-[#DCEBFD] text-[#1257E3]',
  },
  APPROVED: {
    label: 'APPROVED: Disetujui Pemilik Usaha',
    shortLabel: 'APPROVED',
    badgeClass: 'bg-[#DFF5E4] text-[#176B39]',
  },
  REJECTED: {
    label: 'REJECTED: Ditolak',
    shortLabel: 'REJECTED',
    badgeClass: 'bg-[#FDE7E5] text-[#C5221F]',
  },
};

export const SOURCE_META = {
  GROQ: {
    label: 'GROQ',
    badgeClass: 'bg-[#DFF5E4] text-[#176B39]',
  },
  RULE_FALLBACK: {
    label: 'RULE_FALLBACK',
    badgeClass: 'bg-[#DCEBFD] text-[#1257E3]',
  },
  SQL: {
    label: 'SQL',
    badgeClass: 'bg-[#EEF2F8] text-[#0B1220]',
  },
  HUMAN: {
    label: 'HUMAN',
    badgeClass: 'bg-[#0B1220] text-[#FFFFFF]',
  },
  SYSTEM: {
    label: 'SYSTEM',
    badgeClass: 'bg-[#EEF2F8] text-[#5A6475]',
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
