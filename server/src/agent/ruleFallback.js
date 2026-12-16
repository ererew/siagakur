const PRIVE_KEYWORDS = [
  'pribadi',
  'pulsa pribadi',
  'keluarga',
  'rumah tangga',
  'istri',
  'suami',
  'anak',
  'jajan',
  'kado',
  'keponakan',
  'liburan',
  'prive',
  'ambil uang',
  'tarik pribadi',
  'listrik rumah',
];

const ANOMALY_KEYWORDS = [
  'tanpa keterangan',
  'tidak jelas',
  'kurang jelas',
  'belum jelas',
  'laci kas',
];

const INCOME_KEYWORDS = [
  'jual',
  'terima',
  'order',
  'pesanan',
  'lunas',
  'pelunasan',
  'pelanggan',
  'omzet',
  'pemasukan',
  'dp',
  'katering',
  'catering',
  'penjualan',
];

const EXPENSE_RULES = [
  { keywords: ['bahan', 'beras', 'daging', 'ayam', 'sayur', 'bumbu', 'pasar'], category: 'Bahan Baku' },
  { keywords: ['gas', 'lpg', 'listrik', 'air', 'wifi', 'kemasan', 'plastik', 'box'], category: 'Operasional & Kemasan' },
  { keywords: ['gaji', 'upah', 'asisten', 'karyawan', 'tukang'], category: 'Upah Tenaga Kerja' },
  { keywords: ['sewa', 'kontrak', 'lapak', 'ruko'], category: 'Sewa Tempat' },
  { keywords: ['ongkir', 'bensin', 'transport', 'kirim', 'kurir'], category: 'Transportasi & Pengiriman' },
];

function parseIndonesianNumberToken(rawToken, hasMultiplier) {
  const cleaned = rawToken.trim();
  if (hasMultiplier) {
    if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
      return Number(cleaned.replace(/\./g, ''));
    }
    return Number(cleaned.replace(/\./g, (m, offset, str) => {
      const after = str.slice(offset + 1);
      return after.length <= 2 ? '.' : '';
    }).replace(',', '.'));
  }

  const withoutCents = cleaned.replace(/,\d{1,2}$/, '');
  return Number(withoutCents.replace(/[.,]/g, ''));
}

export function extractAmountFromText(rawText) {
  const text = String(rawText || '').toLowerCase();

  const unitMatch = text.match(
    /(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)\b/i
  );
  if (unitMatch) {
    const base = parseIndonesianNumberToken(unitMatch[1], true);
    const unit = unitMatch[2].toLowerCase();
    const multiplier = unit === 'jt' || unit === 'juta' ? 1_000_000 : 1_000;
    const amount = Math.round(base * multiplier);
    if (Number.isFinite(amount) && amount > 0) return amount;
  }

  const rpMatch = text.match(/rp\.?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)(?:,\d{1,2})?/i);
  if (rpMatch) {
    const amount = parseIndonesianNumberToken(rpMatch[1], false);
    if (Number.isFinite(amount) && amount > 0) return amount;
  }

  const plainMatches = text.match(/\b\d{4,}\b|\b\d{1,3}(?:\.\d{3})+\b/g);
  if (plainMatches && plainMatches.length > 0) {
    const candidates = plainMatches
      .map((token) => parseIndonesianNumberToken(token, false))
      .filter((n) => Number.isFinite(n) && n >= 1000);
    if (candidates.length > 0) {
      return Math.max(...candidates);
    }
  }

  return 0;
}

export function parseTransactionFallback(rawText, fallbackReason = 'FALLBACK_RULE_ENGINE') {
  const text = String(rawText || '').trim();
  const lower = text.toLowerCase();
  const amount = extractAmountFromText(text);

  const matchedPrive = PRIVE_KEYWORDS.find((kw) => lower.includes(kw));
  const matchedAnomaly = ANOMALY_KEYWORDS.find((kw) => lower.includes(kw));
  const matchedIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));

  let tx_type = 'EXPENSE';
  let category = 'Operasional Usaha';
  let is_flagged = false;
  let flag_reason = null;

  if (matchedPrive) {
    tx_type = 'PRIVE';
    category = lower.includes('rumah') || lower.includes('anak') ? 'Keperluan Rumah Tangga' : 'Keperluan Pribadi';
    is_flagged = true;
    flag_reason = `Terdeteksi indikasi pengeluaran pribadi/prive ("${matchedPrive}") yang perlu dipisahkan dari pembukuan usaha.`;
  } else if (matchedIncome && !lower.includes('beli') && !lower.includes('belanja') && !lower.includes('bayar')) {
    tx_type = 'INCOME';
    category = lower.includes('katering') || lower.includes('catering') ? 'Penjualan Katering' : 'Pendapatan Usaha';
  } else {
    const matchedExpenseRule = EXPENSE_RULES.find((rule) =>
      rule.keywords.some((kw) => lower.includes(kw))
    );
    if (matchedExpenseRule) {
      category = matchedExpenseRule.category;
    } else if (lower.includes('transfer')) {
      category = 'Transfer Perlu Klarifikasi';
    }
  }

  if (!is_flagged && matchedAnomaly) {
    is_flagged = true;
    flag_reason = `Transaksi mengandung keterangan ambigu ("${matchedAnomaly}"); perlu verifikasi pemilik usaha.`;
  } else if (!is_flagged && tx_type === 'EXPENSE' && lower.includes('transfer') && amount >= 500_000) {
    is_flagged = true;
    flag_reason = 'Transfer nominal besar; perlu konfirmasi apakah termasuk beban usaha atau prive.';
  }

  return {
    raw_text: text,
    tx_type,
    category,
    amount,
    tx_date: new Date().toISOString().slice(0, 10),
    is_flagged,
    flag_reason,
    source: 'RULE_FALLBACK',
    fallback_reason: fallbackReason,
  };
}

function formatIdr(value) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(Number(value || 0)))}`;
}

export function generateNarrativeFallback(
  evaluation,
  flaggedTransactions = [],
  stage = 'PENDING_HUMAN',
  fallbackReason = 'FALLBACK_RULE_ENGINE'
) {
  const score = Number(evaluation.readiness_score ?? 0);
  const grade = String(evaluation.readiness_grade || 'BELUM_SIAP').replace(/_/g, ' ');
  const dsr = Number(evaluation.dsr_percent ?? 0).toFixed(2);
  const netProfit = formatIdr(evaluation.monthly_net_profit);
  const installment = formatIdr(evaluation.monthly_installment);
  const reqPlafon = formatIdr(evaluation.requested_plafon);
  const recPlafon = formatIdr(evaluation.recommended_plafon);
  const reqTenor = evaluation.requested_tenor;
  const recTenor = evaluation.recommended_tenor;
  const flaggedCount = Number(evaluation.unreviewed_flagged_count ?? flaggedTransactions.length ?? 0);
  const priveTotal = formatIdr(evaluation.total_prive);

  if (stage === 'APPROVED') {
    const narrative = [
      `Dossier KUR telah disetujui pemilik usaha dengan Skor Kesiapan ${score}/100 (${grade}).`,
      `Berdasarkan evaluasi deterministik PostgreSQL, rata-rata laba bersih usaha adalah ${netProfit}/bulan terhadap pengajuan plafon ${reqPlafon} tenor ${reqTenor} bulan (estimasi angsuran ${installment}/bulan, DSR ${dsr}%).`,
      `Total prive teridentifikasi sebesar ${priveTotal} (${Number(evaluation.prive_ratio_percent ?? 0).toFixed(2)}% dari omzet) telah dipisahkan dari beban operasional usaha.`,
      `Rekomendasi kapasitas aman bank (DSR <= 35%): plafon hingga ${recPlafon} dengan tenor ${recTenor} bulan.`,
    ].join(' ');

    return {
      narrative,
      source: 'RULE_FALLBACK',
      fallback_reason: fallbackReason,
    };
  }

  const reviewNote =
    flaggedCount > 0
      ? `Ditemukan ${flaggedCount} transaksi berstatus flag/prive yang belum ditinjau pemilik usaha (total prive tercatat ${priveTotal}). Silakan lakukan reklasifikasi atau konfirmasi sebelum menyetujui dossier.`
      : 'Seluruh transaksi sudah terverifikasi dan siap untuk persetujuan final pemilik usaha.';

  const narrative = [
    `Hasil evaluasi awal SiagaKur mencatat Skor Kesiapan ${score}/100 (${grade}) dengan DSR ${dsr}% dan rata-rata laba bersih ${netProfit}/bulan.`,
    `Simulasi pengajuan ${reqPlafon} tenor ${reqTenor} bulan menghasilkan angsuran ${installment}/bulan (rekomendasi aman: ${recPlafon} tenor ${recTenor} bulan).`,
    reviewNote,
    'Proposal berhenti pada status PENDING_HUMAN menunggu verifikasi dan persetujuan Anda.',
  ].join(' ');

  return {
    narrative,
    source: 'RULE_FALLBACK',
    fallback_reason: fallbackReason,
  };
}
