import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { createTransaction, parseTransaction } from '../api/client.js';
import {
  SOURCE_META,
  TX_TYPE_META,
  formatDateId,
  formatIdr,
} from '../utils/formatters.js';

function getSamplePrompts(sector) {
  const normalized = String(sector || '');
  if (/sembako|toko|dagang|ritel|warung|grosir/i.test(normalized)) {
    return [
      'Jual paket sembako harian 1.5jt',
      'Ambil kas toko 200rb buat pulsa pribadi',
      'Transfer 900rb ke rekening keluarga tanpa nota',
    ];
  }
  if (/jasa|bengkel|laundry|salon|fotokopi|konveksi|jahit/i.test(normalized)) {
    return [
      'Terima pembayaran jasa pelanggan 1.2jt',
      'Ambil kas 250rb untuk beli pulsa pribadi',
      'Transfer 1jt ke rekan tanpa keterangan nota',
    ];
  }
  if (/kuliner|katering|makan|minuman|kue/i.test(normalized)) {
    return [
      'Jual katering 1.2jt',
      'Ambil 200rb buat pulsa pribadi',
      'Transfer 1.2jt ke Pak Budi tanpa keterangan',
    ];
  }
  return [
    'Terima penjualan usaha 1.5jt',
    'Ambil kas usaha 200rb buat keperluan pribadi',
    'Transfer 1jt tanpa keterangan nota',
  ];
}

const FILTERS = [
  { id: 'ALL', label: 'Semua' },
  { id: 'FLAGGED', label: 'Perlu Ditinjau' },
  { id: 'INCOME', label: 'Pemasukan' },
  { id: 'EXPENSE', label: 'Beban' },
  { id: 'PRIVE', label: 'Pribadi (Prive)' },
];

function ArrowGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function SpinnerGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4 animate-spin"
    >
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M17 10a7 7 0 0 0-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function QuickBookkeepingPanel({
  umkmId = 1,
  businessSector = '',
  transactions = [],
  onTransactionCreated,
  onJumpToReview,
}) {
  const samplePrompts = useMemo(() => getSamplePrompts(businessSector), [businessSector]);
  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parseError, setParseError] = useState('');
  const [draft, setDraft] = useState(null);
  const [activeFilter, setActiveFilter] = useState('ALL');

  const counts = useMemo(() => {
    const flagged = transactions.filter((tx) => tx.is_flagged && !tx.reviewed_by_human).length;
    const income = transactions.filter((tx) => tx.tx_type === 'INCOME').length;
    const expense = transactions.filter((tx) => tx.tx_type === 'EXPENSE').length;
    const prive = transactions.filter((tx) => tx.tx_type === 'PRIVE').length;
    return {
      ALL: transactions.length,
      FLAGGED: flagged,
      INCOME: income,
      EXPENSE: expense,
      PRIVE: prive,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (activeFilter === 'FLAGGED') {
      return transactions.filter((tx) => tx.is_flagged && !tx.reviewed_by_human);
    }
    if (activeFilter === 'INCOME' || activeFilter === 'EXPENSE' || activeFilter === 'PRIVE') {
      return transactions.filter((tx) => tx.tx_type === activeFilter);
    }
    return transactions;
  }, [transactions, activeFilter]);

  async function handleParseSubmit(event, customText = null) {
    if (event) event.preventDefault();
    const cleaned = String(customText ?? rawText).trim();
    if (!cleaned) {
      setParseError('Tuliskan catatan transaksi terlebih dahulu sebelum dianalisis.');
      return;
    }

    setParsing(true);
    setParseError('');
    try {
      const data = await parseTransaction(cleaned);
      const parsed = data.parsed;
      setDraft({
        raw_text: parsed.raw_text,
        tx_type: parsed.tx_type,
        category: parsed.category,
        amount: String(parsed.amount || ''),
        tx_date: parsed.tx_date || new Date().toISOString().slice(0, 10),
        is_flagged: Boolean(parsed.is_flagged),
        flag_reason: parsed.flag_reason || '',
        source: parsed.source || 'RULE_FALLBACK',
        fallback_reason: parsed.fallback_reason || null,
        latency_ms: parsed.latency_ms ?? 0,
      });
    } catch (err) {
      setParseError(err.message || 'Gagal menganalisis teks transaksi.');
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveDraft(event) {
    event.preventDefault();
    if (!draft) return;

    const numericAmount = Number(draft.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setParseError('Nominal transaksi harus berupa angka lebih dari 0.');
      return;
    }
    if (!draft.category.trim()) {
      setParseError('Kategori transaksi wajib diisi.');
      return;
    }

    setSaving(true);
    setParseError('');
    try {
      await createTransaction({
        umkm_id: umkmId,
        raw_text: draft.raw_text,
        tx_type: draft.tx_type,
        category: draft.category.trim(),
        amount: numericAmount,
        tx_date: draft.tx_date,
        is_flagged: draft.is_flagged,
        flag_reason: draft.is_flagged ? draft.flag_reason || null : null,
        parse_source: draft.source,
        reviewed_by_human: !draft.is_flagged,
      });
      setDraft(null);
      setRawText('');
      if (onTransactionCreated) {
        await onTransactionCreated(draft.raw_text);
      }
    } catch (err) {
      setParseError(err.message || 'Gagal menyimpan transaksi ke database.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      id="panel-pembukuan"
      aria-labelledby="heading-pembukuan"
      className="no-print siaga-glossy-card rounded-[20px] p-6 sm:p-8"
    >
      <div>
        <h2
          id="heading-pembukuan"
          className="siaga-section-h2"
        >
          Pembukuan Cepat
        </h2>
        <p className="mt-1.5 max-w-[65ch] text-[14px] leading-relaxed text-[#4F6482] sm:text-[15px]">
          Catat kas harian dengan bahasa sehari-hari. Sistem memisahkan pemasukan, beban usaha, dan indikasi prive.
        </p>
      </div>

      <form onSubmit={handleParseSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="raw-tx-input"
            className="block text-[14px] font-medium text-[#102341]"
          >
            Catat transaksi dengan bahasa sehari-hari
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              id="raw-tx-input"
              type="text"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Contoh: ${samplePrompts[0]} atau ${samplePrompts[1]}`}
              className="h-12 w-full min-w-0 flex-1 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB] px-4 text-[16px] text-[#102341] placeholder:text-[#4F6482] hover:border-[#9FB1C8]/55 focus:border-2 focus:border-[#1E3E72]"
            />
            <button
              type="submit"
              disabled={parsing}
              className="clearday-btn-primary group inline-flex h-12 w-full shrink-0 items-center justify-between gap-4 rounded-[10px] pl-5 pr-2 text-[15px] font-bold sm:w-auto"
            >
              <span>{parsing ? 'Menganalisis' : 'Analisis Teks'}</span>
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-[#EEF4FB] text-[#1E3E72]"
              >
                {parsing ? <SpinnerGlyph /> : <ArrowGlyph />}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[13px] font-medium text-[#4F6482]">Contoh cepat:</span>
          {samplePrompts.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={parsing}
              onClick={() => {
                setRawText(sample);
                setParseError('');
                handleParseSubmit(null, sample);
              }}
              className="clearday-ease inline-flex min-h-[42px] items-center rounded-[8px] border border-[#CFDEEE] bg-[#EEF4FB]/85 px-3.5 py-2 text-left text-[13px] font-medium text-[#102341] transition-colors duration-150 hover:border-[#9FB1C8]/50 hover:bg-[#DCE5F0] disabled:opacity-60"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {parseError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-[14px] border border-[#F5B5B5] bg-[#FEE2E2] px-4 py-3 text-[13px] font-medium text-[#B91C1C]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-4 w-4 shrink-0"
          >
            <circle cx="10" cy="10" r="8" />
            <path d="M10 6v4.5M10 13.5h.01" strokeLinecap="round" />
          </svg>
          <span>{parseError}</span>
        </div>
      )}

      <AnimatePresence>
        {draft && (
          <motion.form
            key="draft-preview-form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleSaveDraft}
            className="mt-6 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB] p-5 sm:p-6"
          >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[16px] font-bold text-[#102341]">Hasil Analisis Transaksi</h3>
            <span
              className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${
                (SOURCE_META[draft.source] || SOURCE_META.RULE_FALLBACK).badgeClass
              }`}
            >
              {(SOURCE_META[draft.source] || SOURCE_META.RULE_FALLBACK).label}
            </span>
          </div>

          <details className="mt-2 text-[12px] text-[#4F6482]">
            <summary className="inline-flex items-center font-medium text-[#4F6482] hover:text-[#102341]">
              Detail Teknis
            </summary>
            <p className="mt-1.5 rounded-[10px] border border-[#CFDEEE] bg-[#FFFFFF] px-3 py-2 font-mono tabular-nums text-[#4F6482]">
              Sumber: {draft.source} | Latensi: {draft.latency_ms} ms
              {draft.fallback_reason ? ` | Alasan fallback: ${draft.fallback_reason}` : ''}
            </p>
          </details>

          {draft.is_flagged && (
            <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#F5B5B5] bg-[#FEE2E2] px-3.5 py-2.5 text-[13px] font-medium text-[#B91C1C]">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="mt-0.5 h-4 w-4 shrink-0"
              >
                <circle cx="10" cy="10" r="8" />
                <path d="M10 6v4.5M10 13.5h.01" strokeLinecap="round" />
              </svg>
              <span>
                Peringatan Agen: {draft.flag_reason || 'Transaksi terindikasi prive atau perlu klarifikasi.'}
              </span>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="draft-type" className="block text-[14px] font-medium text-[#102341]">
                Tipe Transaksi
              </label>
              <select
                id="draft-type"
                value={draft.tx_type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    tx_type: nextType,
                    is_flagged: nextType === 'PRIVE' ? true : prev.is_flagged,
                  }));
                }}
                className="mt-2 h-12 w-full rounded-[14px] border border-[#CFDEEE] bg-[#FFFFFF] px-4 text-[15px] text-[#102341] hover:border-[#9FB1C8]/55 focus:border-2 focus:border-[#1E3E72]"
              >
                <option value="INCOME">Pemasukan Usaha</option>
                <option value="EXPENSE">Beban Operasional Usaha</option>
                <option value="PRIVE">Pengeluaran Pribadi (Prive)</option>
              </select>
            </div>

            <div>
              <label htmlFor="draft-amount" className="block text-[14px] font-medium text-[#102341]">
                Nominal (Rp)
              </label>
              <input
                id="draft-amount"
                type="number"
                min="1"
                step="1"
                value={draft.amount}
                onChange={(e) => setDraft((prev) => ({ ...prev, amount: e.target.value }))}
                className="mt-2 h-12 w-full rounded-[14px] border border-[#CFDEEE] bg-[#FFFFFF] px-4 text-[16px] font-medium text-[#102341] tabular-nums hover:border-[#9FB1C8]/55 focus:border-2 focus:border-[#1E3E72]"
              />
            </div>

            <div>
              <label htmlFor="draft-category" className="block text-[14px] font-medium text-[#102341]">
                Kategori
              </label>
              <input
                id="draft-category"
                type="text"
                value={draft.category}
                onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                className="mt-2 h-12 w-full rounded-[14px] border border-[#CFDEEE] bg-[#FFFFFF] px-4 text-[15px] text-[#102341] hover:border-[#9FB1C8]/55 focus:border-2 focus:border-[#1E3E72]"
              />
            </div>

            <div>
              <label htmlFor="draft-date" className="block text-[14px] font-medium text-[#102341]">
                Tanggal
              </label>
              <input
                id="draft-date"
                type="date"
                value={draft.tx_date}
                onChange={(e) => setDraft((prev) => ({ ...prev, tx_date: e.target.value }))}
                className="mt-2 h-12 w-full rounded-[14px] border border-[#CFDEEE] bg-[#FFFFFF] px-4 text-[15px] text-[#102341] hover:border-[#9FB1C8]/55 focus:border-2 focus:border-[#1E3E72]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="clearday-btn-primary group inline-flex h-12 w-full items-center justify-between gap-4 rounded-[10px] pl-5 pr-2 text-[15px] font-bold sm:w-auto"
            >
              <span>{saving ? 'Menyimpan' : 'Simpan ke Pembukuan'}</span>
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-[#EEF4FB] text-[#1E3E72]"
              >
                {saving ? <SpinnerGlyph /> : <ArrowGlyph />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDraft(null)}
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-[#CFDEEE] bg-[#FFFFFF] px-6 text-[15px] font-medium text-[#102341] transition-colors hover:bg-[#DCE5F0]"
            >
              Batal
            </button>
          </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Riwayat Transaksi */}
      <div className="mt-8 border-t border-[#CFDEEE] pt-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[17px] font-bold text-[#102341]">
              Riwayat Transaksi ({filteredTransactions.length})
            </h3>
          </div>

          <div
            role="group"
            aria-label="Filter riwayat transaksi"
            className="flex flex-nowrap gap-1.5 overflow-x-auto rounded-[12px] border border-[#CFDEEE] bg-[#EEF4FB] p-1.5 sm:inline-flex sm:flex-wrap sm:overflow-visible"
          >
            {FILTERS.map((filter) => {
              const selected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`clearday-ease relative inline-flex min-h-[42px] shrink-0 items-center whitespace-nowrap rounded-[8px] px-3.5 text-[13px] font-semibold transition-colors duration-150 sm:px-4 ${
                    selected
                      ? 'text-[#FFFFFF]'
                      : 'text-[#4F6482] hover:bg-[#E4EEF8] hover:text-[#102341]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="filter-active-pill"
                      aria-hidden="true"
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 rounded-[8px] bg-[#1E3E72] shadow-[0_6px_14px_-6px_rgba(16,35,65,0.35)]"
                    />
                  )}
                  <span className="relative z-10 tabular-nums">
                    {filter.label} ({counts[filter.id]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="mt-4 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB] p-5 text-[14px] text-[#4F6482]">
            Tidak ada transaksi pada filter ini. Tambahkan catatan transaksi di atas atau pilih filter lain.
          </div>
        ) : (
          <>
            {/* Mobile cards (< md) */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.ul
                key={`mobile-list-${activeFilter}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 space-y-2.5 md:hidden"
              >
                {filteredTransactions.map((tx) => {
                  const typeMeta = TX_TYPE_META[tx.tx_type] || TX_TYPE_META.EXPENSE;
                  const needsReview = tx.is_flagged && !tx.reviewed_by_human;
                  return (
                    <li
                      key={tx.id}
                      className={`wayfarer-lift-card rounded-[14px] border p-4 ${
                        needsReview
                          ? 'border-[#B8C6D8] bg-[#DCE5F0]/85'
                          : 'border-[#CFDEEE] bg-[#EEF4FB]/90'
                      }`}
                    >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex min-h-6 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-none ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.label}
                      </span>
                      <span className="text-[15px] font-semibold text-[#102341] tabular-nums">
                        {typeMeta.sign} {formatIdr(tx.amount)}
                      </span>
                    </div>
                    <p className="mt-2.5 text-[15px] font-medium text-[#102341]">{tx.raw_text}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#4F6482]">
                      <span>
                        {tx.category} | {formatDateId(tx.tx_date)}
                      </span>
                      <span>{(SOURCE_META[tx.parse_source] || SOURCE_META.RULE_FALLBACK).label}</span>
                    </div>
                    {needsReview && (
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#CFDEEE] pt-3">
                        <span className="text-[13px] font-medium text-[#B91C1C]">
                          Perlu tinjauan pemilik
                        </span>
                        <button
                          type="button"
                          onClick={onJumpToReview}
                          className="inline-flex min-h-[42px] items-center rounded-[10px] bg-[#1E3E72] px-4 text-[13px] font-bold text-[#FFFFFF] hover:bg-[#16305A]"
                        >
                          Tinjau Persetujuan
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
              </motion.ul>
            </AnimatePresence>

            {/* Desktop table (md+) */}
            <div className="mt-4 hidden overflow-x-auto rounded-[14px] border border-[#CFDEEE] md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="h-11 bg-[#E4EEF8] text-[13px] font-medium text-[#4F6482]">
                    <th className="px-3.5">Transaksi</th>
                    <th className="px-3">Tipe dan Kategori</th>
                    <th className="px-3 text-right">Nominal</th>
                    <th className="px-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.tbody
                    key={`desktop-table-${activeFilter}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="divide-y divide-[#CFDEEE] bg-[#EEF4FB]/85 text-[14px]"
                  >
                    {filteredTransactions.map((tx) => {
                      const typeMeta = TX_TYPE_META[tx.tx_type] || TX_TYPE_META.EXPENSE;
                      const needsReview = tx.is_flagged && !tx.reviewed_by_human;
                      return (
                        <tr
                          key={tx.id}
                          className={`transition-colors duration-200 ${
                            needsReview ? 'bg-[#DCE5F0]/80 hover:bg-[#DCE5F0]' : 'hover:bg-[#EEF4FB]'
                          }`}
                        >
                        <td className="min-w-0 px-3.5 py-3">
                          <p className="font-medium text-[#102341]">{tx.raw_text}</p>
                          <p className="mt-0.5 text-[12px] text-[#4F6482]">
                            {formatDateId(tx.tx_date)} |{' '}
                            {(SOURCE_META[tx.parse_source] || SOURCE_META.RULE_FALLBACK).label}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex min-h-6 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-none ${typeMeta.badgeClass}`}
                          >
                            {typeMeta.label}
                          </span>
                          <p className="mt-1 text-[12px] text-[#4F6482]">{tx.category}</p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-[#102341] tabular-nums">
                          {typeMeta.sign} {formatIdr(tx.amount)}
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-3 text-right">
                          {needsReview ? (
                            <button
                              type="button"
                              onClick={onJumpToReview}
                              className="inline-flex min-h-[42px] items-center rounded-[10px] bg-[#1E3E72] px-3.5 text-[12px] font-bold text-[#FFFFFF] hover:bg-[#16305A]"
                            >
                              Perlu Tinjau
                            </button>
                          ) : (
                            <span className="inline-flex min-h-6 items-center whitespace-nowrap rounded-full bg-[#E6F6EF] px-2.5 py-0.5 text-[12px] font-medium leading-none text-[#0F6B4A] ring-1 ring-[#A7DFC7]">
                              Terverifikasi
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  </motion.tbody>
                </AnimatePresence>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
