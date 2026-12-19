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

function formatPct(value) {
  return `${Number(value ?? 0).toFixed(2).replace('.', ',')}%`;
}

export function deriveAssistantActions(question, context) {
  const lower = String(question || '').toLowerCase();
  const ev = context?.evaluation || {};
  const profile = context?.profile || {};
  const proposal = context?.latest_proposal || null;
  const actions = [];

  if (/(pajak|pph|500|omzet tahun|laba rugi|laporan)/i.test(lower)) {
    actions.push({ label: 'Buka Laba Rugi & Pajak', targetType: 'route', target: '/workspace/laporan' });
  }
  if (/(prive|pribadi|flag|anomali|hitl|setuju|audit|dossier|cetak|pdf)/i.test(lower)) {
    actions.push({
      label: proposal?.status === 'APPROVED' ? 'Lihat Dossier Siap-Bank' : 'Buka Panel Persetujuan',
      targetType: 'section',
      target: proposal?.status === 'APPROVED' ? 'bank-dossier-section' : 'panel-hitl',
    });
  }
  if (/(plafon|tenor|angsuran|cicilan|dsr|simulasi|pinjam|kur)/i.test(lower)) {
    actions.push({ label: 'Buka Simulasi KUR', targetType: 'section', target: 'panel-simulasi' });
  }
  if (/(nib|halal|p-irt|pirt|legal|izin bank|consent|profil)/i.test(lower)) {
    actions.push({ label: 'Buka Profil & Izin Bank', targetType: 'route', target: '/workspace/profil' });
  }

  if (actions.length === 0) {
    if (Number(ev.unreviewed_flagged_count || 0) > 0) {
      actions.push({ label: 'Tinjau Transaksi Prive', targetType: 'section', target: 'panel-hitl' });
    } else if (!profile.bank_consent) {
      actions.push({ label: 'Atur Izin Akses Bank', targetType: 'route', target: '/workspace/profil' });
    } else {
      actions.push({ label: 'Lihat Simulasi KUR', targetType: 'section', target: 'panel-simulasi' });
    }
  }

  return actions.slice(0, 2);
}

export function answerUmkmQuestionFallback(
  question,
  context,
  fallbackReason = 'FALLBACK_RULE_ENGINE'
) {
  const lower = String(question || '').toLowerCase();
  const profile = context?.profile || {};
  const ev = context?.evaluation || {};
  const proposal = context?.latest_proposal || null;
  const flagged = Array.isArray(context?.flagged_transactions) ? context.flagged_transactions : [];

  const businessName = profile.business_name || 'usaha Anda';
  const score = Number(ev.readiness_score ?? 0);
  const dsr = Number(ev.dsr_percent ?? 0);
  const netMonthly = formatIdr(ev.monthly_net_profit);
  const totalIncome = formatIdr(ev.total_income);
  const totalExpense = formatIdr(ev.total_expense);
  const totalPrive = formatIdr(ev.total_prive);
  const priveRatio = formatPct(ev.prive_ratio_percent);
  const reqPlafon = formatIdr(ev.requested_plafon);
  const reqTenor = Number(ev.requested_tenor ?? 24);
  const installment = formatIdr(ev.monthly_installment);
  const recPlafon = formatIdr(ev.recommended_plafon);
  const recTenor = Number(ev.recommended_tenor ?? 24);
  const unreviewed = Number(ev.unreviewed_flagged_count ?? flagged.length ?? 0);
  const actions = deriveAssistantActions(question, context);

  let answer = '';

  if (/(pajak|pph|pp 55|500 ?jt|500 ?juta)/i.test(lower)) {
    const yearIncome = formatIdr(ev.current_year_income);
    const threshold = formatIdr(ev.tax_exempt_threshold);
    const estTax = Number(ev.estimated_pph_final ?? 0);
    if (estTax > 0) {
      answer = `Omzet tahun berjalan ${businessName} tercatat ${yearIncome} (melewati ambang bebas pajak ${threshold}). Estimasi PPh Final UMKM 0,5% atas selisih kena pajak adalah ${formatIdr(estTax)}. Angka ini bersifat estimasi pencatatan mandiri, bukan ketetapan pajak resmi.`;
    } else {
      answer = `Omzet tahun berjalan ${businessName} tercatat ${yearIncome}, masih berada di bawah ambang bebas PPh Final UMKM (${threshold} per tahun sesuai PP 55/2022). Estimasi PPh Final saat ini Rp 0.`;
    }
  } else if (/(prive|pribadi|flag|anomali|meragukan|hitl|setuju|dossier|cetak|pdf)/i.test(lower)) {
    if (unreviewed > 0) {
      const sample = flagged
        .slice(0, 2)
        .map((tx) => `"${tx.raw_text}" (${formatIdr(tx.amount)})`)
        .join(' dan ');
      answer = `Saat ini ada ${unreviewed} transaksi pribadi/meragukan yang belum ditinjau pada ${businessName} (total prive ${totalPrive}, rasio ${priveRatio} dari omzet), antara lain ${sample}. Silakan konfirmasi di Panel Persetujuan lalu jalankan audit dan berikan persetujuan Anda agar Dossier KUR terbuka.`;
    } else if (proposal?.status === 'APPROVED') {
      answer = `Seluruh transaksi prive pada ${businessName} (total ${totalPrive}, rasio ${priveRatio}) sudah terverifikasi dan Dossier KUR Siap-Bank berstatus TERBUKA. Anda bisa langsung mencetak atau menyimpan Paket Dokumen Pengajuan KUR dalam format PDF.`;
    } else {
      answer = `Tidak ada transaksi flagged yang tertunda pada ${businessName} (total prive terpisah ${totalPrive}). Jalankan audit kesiapan di Panel Persetujuan lalu klik "Setujui Dossier KUR" untuk menerbitkan berkas siap-bank.`;
    }
  } else if (/(plafon|tenor|angsuran|cicilan|dsr|pinjam|rekomendasi|aman|simulasi)/i.test(lower)) {
    const statusDsr =
      dsr <= 35
        ? `masih dalam ambang kehati-hatian (maks. 35,00%)`
        : `melebihi ambang aman 35,00% sehingga disarankan menyesuaikan plafon atau tenor`;
    answer = `Dengan rata-rata laba bersih ${netMonthly}/bulan, simulasi plafon ${reqPlafon} tenor ${reqTenor} bulan menghasilkan estimasi angsuran ${installment}/bulan (DSR ${formatPct(dsr)}, ${statusDsr}). Rekomendasi kapasitas aman untuk ${businessName} adalah plafon hingga ${recPlafon} dengan tenor ${recTenor} bulan.`;
  } else if (/(nib|halal|p-irt|pirt|legal|izin bank|consent|syarat)/i.test(lower)) {
    const missing = [];
    if (!profile.has_nib) missing.push('NIB');
    if (!profile.has_pirt) missing.push('P-IRT');
    if (!profile.has_halal) missing.push('Sertifikat Halal');
    const legalNote =
      missing.length === 0
        ? 'Seluruh dokumen legalitas dasar (NIB, P-IRT, dan Halal) sudah tercatat lengkap.'
        : `Dokumen yang belum dilengkapi: ${missing.join(', ')}.`;
    const consentNote = profile.bank_consent
      ? 'Izin akses mitra bank sudah aktif sehingga analis bank dapat meninjau ringkasan usaha Anda.'
      : 'Izin akses mitra bank masih nonaktif (privat); aktifkan di tab Profil & Izin Bank bila sudah siap dibagikan.';
    answer = `${legalNote} ${consentNote}`;
  } else if (/(skor|nilai|naik|tingkat|kenapa|mengapa|langkah|prioritas|cara)/i.test(lower)) {
    const tips = [];
    if (dsr > 35) tips.push(`sesuaikan plafon ke rekomendasi aman ${recPlafon} (tenor ${recTenor} bulan) agar DSR turun ke <= 35%`);
    if (unreviewed > 0) tips.push(`tinjau ${unreviewed} transaksi pribadi/flagged di Panel Persetujuan`);
    if (Number(ev.months_recorded ?? 0) < 3) tips.push('tambah catatan kas rutin minimal 3 bulan berturut-turut');
    if (!profile.has_nib) tips.push('lengkapi data NIB di tab Profil & Izin Bank');
    const tipText =
      tips.length > 0
        ? `Langkah tercepat untuk meningkatkannya: ${tips.join('; ')}.`
        : 'Seluruh komponen pembukuan, pemisahan prive, dan kapasitas DSR sudah sangat baik.';
    answer = `Skor kesiapan KUR ${businessName} saat ini ${score}/100 (rincian: DSR ${ev.score_dsr ?? 0}/35, Margin ${ev.score_margin ?? 0}/20, Konsistensi ${ev.score_consistency ?? 0}/20, Tata Kelola & Prive ${ev.score_governance ?? 0}/25). ${tipText}`;
  } else if (/(omzet|pendapatan|beban|laba|untung|rugi|kas|keuangan|ringkasan)/i.test(lower)) {
    answer = `Ringkasan kas ${businessName} (${ev.months_recorded ?? 0} bulan, ${ev.total_transactions ?? 0} transaksi): total omzet ${totalIncome}, beban operasional ${totalExpense}, prive terpisah ${totalPrive}, dan rata-rata laba bersih ${netMonthly}/bulan (margin ${formatPct(ev.profit_margin_percent)}).`;
  } else {
    answer = `Halo, saya Asisten Siaga untuk ${businessName}. Saat ini skor kesiapan KUR tercatat ${score}/100 dengan rata-rata laba bersih ${netMonthly}/bulan, DSR ${formatPct(dsr)}, dan rekomendasi plafon aman hingga ${recPlafon} (${recTenor} bulan). Anda bisa menanyakan rincian skor, simulasi angsuran, transaksi prive (${unreviewed} menunggu tinjauan), legalitas, atau estimasi PPh Final 0,5%.`;
  }

  return {
    answer,
    source: 'RULE_FALLBACK',
    fallback_reason: fallbackReason,
    suggested_actions: actions,
  };
}
