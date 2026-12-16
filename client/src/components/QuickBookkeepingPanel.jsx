import { useMemo, useState } from 'react';
import { createTransaction, parseTransaction } from '../api/client.js';
import {
  SOURCE_META,
  TX_TYPE_META,
  formatDateId,
  formatIdr,
} from '../utils/formatters.js';

const SAMPLE_PROMPTS = [
  'Jual katering 1.2jt',
  'Ambil 200rb buat pulsa pribadi',
  'Transfer 1.2jt ke Pak Budi tanpa keterangan',
];

const FILTERS = [
  { id: 'ALL', label: 'Semua' },
  { id: 'FLAGGED', label: 'Perlu Ditinjau' },
  { id: 'INCOME', label: 'Pemasukan' },
  { id: 'EXPENSE', label: 'Beban' },
  { id: 'PRIVE', label: 'Prive' },
];

export default function QuickBookkeepingPanel({
  umkmId = 1,
  transactions = [],
  onTransactionCreated,
  onJumpToReview,
}) {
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

  async function handleParseSubmit(event) {
    event.preventDefault();
    const cleaned = rawText.trim();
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
      className="no-print rounded-lg border border-[#DDD7CC] bg-[#FFFFFF] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="heading-pembukuan" className="text-lg font-bold text-[#18221F]">
            Pembukuan Cepat
          </h2>
          <p className="mt-1 text-sm text-[#4A5550]">
            Masukkan catatan kas harian. Sistem memisahkan pendapatan usaha, beban, dan indikasi prive pribadi.
          </p>
        </div>
      </div>

      <form onSubmit={handleParseSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="raw-tx-input" className="block text-sm font-semibold text-[#18221F]">
            Catat transaksi dengan bahasa sehari-hari
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="raw-tx-input"
              type="text"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Contoh: Jual katering 1.2jt atau Ambil 200rb buat pulsa pribadi"
              className="min-h-[44px] w-full min-w-0 flex-1 rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#18221F] placeholder:text-[#4A5550]/70"
            />
            <button
              type="submit"
              disabled={parsing}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-[#0F5132] px-4 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
            >
              {parsing ? 'Menganalisis...' : 'Analisis Teks'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#4A5550]">Contoh cepat:</span>
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setRawText(sample);
                setParseError('');
              }}
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] bg-[#F7F5F0] px-3 py-1.5 text-left text-xs font-medium text-[#18221F] transition-colors hover:bg-[#F2EFE9]"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {parseError && (
        <div
          role="alert"
          className="mt-3 rounded-md border border-[#B91C1C] bg-[#FEE2E2] px-3.5 py-2.5 text-sm font-medium text-[#7F1D1D]"
        >
          {parseError}
        </div>
      )}

      {draft && (
        <form
          onSubmit={handleSaveDraft}
          className="mt-4 rounded-md border border-[#8C857B] bg-[#F7F5F0] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#18221F]">Hasil Parsing Transaksi</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center rounded-sm px-2 py-0.5 font-mono font-semibold ${
                  (SOURCE_META[draft.source] || SOURCE_META.RULE_FALLBACK).badgeClass
                }`}
              >
                Sumber: {draft.source}
              </span>
              <span className="font-mono text-[#4A5550]">{draft.latency_ms} ms</span>
            </div>
          </div>

          {draft.source === 'RULE_FALLBACK' && draft.fallback_reason && (
            <p className="mt-2 text-xs text-[#78350F]">
              Mode fallback aktif ({draft.fallback_reason}): teks diproses menggunakan mesin aturan deterministik lokal.
            </p>
          )}

          {draft.is_flagged && (
            <div className="mt-3 rounded-sm border border-[#B45309] bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#78350F]">
              Peringatan Agen: {draft.flag_reason || 'Transaksi terindikasi prive atau perlu klarifikasi sebelum pengajuan KUR.'}
            </div>
          )}

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="draft-type" className="block text-xs font-semibold text-[#18221F]">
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
                className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 text-sm text-[#18221F]"
              >
                <option value="INCOME">Pemasukan (INCOME)</option>
                <option value="EXPENSE">Beban Usaha (EXPENSE)</option>
                <option value="PRIVE">Prive Pribadi (PRIVE)</option>
              </select>
            </div>

            <div>
              <label htmlFor="draft-amount" className="block text-xs font-semibold text-[#18221F]">
                Nominal (Rp)
              </label>
              <input
                id="draft-amount"
                type="number"
                min="1"
                step="1"
                value={draft.amount}
                onChange={(e) => setDraft((prev) => ({ ...prev, amount: e.target.value }))}
                className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 font-mono text-sm text-[#18221F] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="draft-category" className="block text-xs font-semibold text-[#18221F]">
                Kategori
              </label>
              <input
                id="draft-category"
                type="text"
                value={draft.category}
                onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 text-sm text-[#18221F]"
              />
            </div>

            <div>
              <label htmlFor="draft-date" className="block text-xs font-semibold text-[#18221F]">
                Tanggal
              </label>
              <input
                id="draft-date"
                type="date"
                value={draft.tx_date}
                onChange={(e) => setDraft((prev) => ({ ...prev, tx_date: e.target.value }))}
                className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 text-sm text-[#18221F]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#0F5132] px-4 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan ke Pembukuan'}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#8C857B] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#18221F] transition-colors hover:bg-[#F2EFE9]"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 border-t border-[#DDD7CC] pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-[#18221F]">
            Riwayat Transaksi ({filteredTransactions.length})
          </h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter riwayat transaksi">
            {FILTERS.map((filter) => {
              const selected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`inline-flex min-h-[44px] items-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#18221F] text-[#FFFFFF]'
                      : 'border border-[#8C857B] bg-[#FFFFFF] text-[#18221F] hover:bg-[#F2EFE9]'
                  }`}
                >
                  {filter.label} ({counts[filter.id]})
                </button>
              );
            })}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="mt-4 rounded-md border border-[#DDD7CC] bg-[#F7F5F0] p-4 text-sm text-[#4A5550]">
            Tidak ada transaksi pada filter ini. Tambahkan catatan transaksi di atas atau pilih filter lain.
          </div>
        ) : (
          <>
            {/* Tampilan kartu mobile agar bebas scroll horizontal */}
            <ul className="mt-4 space-y-2.5 md:hidden">
              {filteredTransactions.map((tx) => {
                const typeMeta = TX_TYPE_META[tx.tx_type] || TX_TYPE_META.EXPENSE;
                const needsReview = tx.is_flagged && !tx.reviewed_by_human;
                return (
                  <li
                    key={tx.id}
                    className={`rounded-md border p-3 ${
                      needsReview
                        ? 'border-[#B45309] bg-[#FEF3C7]/40'
                        : 'border-[#DDD7CC] bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold ${typeMeta.badgeClass}`}>
                        {typeMeta.label}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#18221F] tabular-nums">
                        {typeMeta.sign} {formatIdr(tx.amount)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-[#18221F]">{tx.raw_text}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5550]">
                      <span>
                        {tx.category} | {formatDateId(tx.tx_date)}
                      </span>
                      <span className="font-mono">{tx.parse_source}</span>
                    </div>
                    {needsReview && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#B45309]/30 pt-2">
                        <span className="text-xs font-semibold text-[#78350F]">
                          Perlu tinjauan pemilik
                        </span>
                        <button
                          type="button"
                          onClick={onJumpToReview}
                          className="inline-flex min-h-[44px] items-center rounded-md border border-[#B45309] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#78350F] hover:bg-[#FEF3C7]"
                        >
                          Tinjau di Panel HITL
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Tabel desktop terstruktur */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DDD7CC] text-xs font-semibold text-[#4A5550]">
                    <th className="py-2.5 pr-3">Tanggal</th>
                    <th className="py-2.5 pr-3">Catatan Transaksi</th>
                    <th className="py-2.5 pr-3">Tipe dan Kategori</th>
                    <th className="py-2.5 pr-3 text-right">Nominal</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD7CC]">
                  {filteredTransactions.map((tx) => {
                    const typeMeta = TX_TYPE_META[tx.tx_type] || TX_TYPE_META.EXPENSE;
                    const needsReview = tx.is_flagged && !tx.reviewed_by_human;
                    return (
                      <tr
                        key={tx.id}
                        className={needsReview ? 'bg-[#FEF3C7]/45' : 'hover:bg-[#F7F5F0]/70'}
                      >
                        <td className="whitespace-nowrap py-3 pr-3 text-xs text-[#4A5550]">
                          {formatDateId(tx.tx_date)}
                        </td>
                        <td className="max-w-xs py-3 pr-3">
                          <p className="font-medium text-[#18221F]">{tx.raw_text}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#4A5550]">
                            Parse: {tx.parse_source}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <span className={`inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold ${typeMeta.badgeClass}`}>
                            {typeMeta.label}
                          </span>
                          <p className="mt-1 text-xs text-[#4A5550]">{tx.category}</p>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3 text-right font-mono font-semibold text-[#18221F] tabular-nums">
                          {typeMeta.sign} {formatIdr(tx.amount)}
                        </td>
                        <td className="whitespace-nowrap py-3 text-right">
                          {needsReview ? (
                            <button
                              type="button"
                              onClick={onJumpToReview}
                              className="inline-flex min-h-[44px] items-center rounded-md border border-[#B45309] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#78350F] hover:bg-[#FEF3C7]"
                            >
                              Perlu Tinjau
                            </button>
                          ) : (
                            <span className="inline-flex rounded-sm bg-[#E7F3EC] px-2 py-1 text-xs font-medium text-[#0B3D26]">
                              Terverifikasi
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
