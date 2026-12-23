import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getBankSubmissions, reviewBankSubmission } from '../api/client.js';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AppLink } from '../lib/router.js';
import {
  BANK_REVIEW_META,
  READINESS_GRADE_META,
  formatDateTimeId,
  formatIdr,
  formatPercent,
} from '../utils/formatters.js';

const TENOR_OPTIONS = [6, 12, 18, 24, 36, 48, 60];

export default function BankPortalPage({ onNotify }) {
  const { user } = useAuth();
  const canAccess = user && ['BANK_ANALYST', 'SUPER_ADMIN'].includes(user.role);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('DISETUJUI_BANK');
  const [reviewPlafon, setReviewPlafon] = useState('');
  const [reviewTenor, setReviewTenor] = useState('24');
  const [reviewNote, setReviewNote] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const loadSubmissions = useCallback(async () => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await getBankSubmissions();
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar pengajuan KUR mitra bank.');
    } finally {
      setLoading(false);
    }
  }, [canAccess]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  useEffect(() => {
    if (!selected) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') setSelected(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  function openReviewModal(sub) {
    setSelected(sub);
    setReviewStatus(
      sub.bank_status === 'MENUNGGU_REVIEW' ? 'DISETUJUI_BANK' : sub.bank_status
    );
    setReviewPlafon(
      String(
        Math.round(
          Number(sub.reviewed_plafon || sub.dossier_plafon || sub.target_plafon || 15000000)
        )
      )
    );
    setReviewTenor(
      String(sub.reviewed_tenor || sub.dossier_tenor || sub.target_tenor || 24)
    );
    setReviewNote(sub.reviewer_note || '');
  }

  async function handleSubmitReview(event) {
    event.preventDefault();
    if (!selected) return;
    setSavingReview(true);
    setError('');
    try {
      await reviewBankSubmission(selected.umkm_id, {
        status: reviewStatus,
        reviewed_plafon: Number(reviewPlafon),
        reviewed_tenor: Number.parseInt(reviewTenor, 10),
        reviewer_note: reviewNote,
      });
      setSelected(null);
      await loadSubmissions();
      onNotify?.(`Keputusan verifikasi KUR untuk ${selected.business_name} berhasil disimpan.`);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan keputusan review bank.');
    } finally {
      setSavingReview(false);
    }
  }

  if (!canAccess) {
    return (
      <main id="main-workspace" className="mx-auto max-w-[960px] px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 text-center sm:p-8">
          <h1 className="text-[28px] font-normal tracking-[0.025em] text-[#EEF1F6]">
            Portal Analis KUR Mitra Perbankan
          </h1>
          <p className="mx-auto mt-2.5 max-w-[60ch] text-[14px] leading-relaxed text-[#8793A8]">
            Masuk menggunakan akun Analis Bank atau Super Admin untuk meninjau berkas Dossier KUR
            dari UMKM yang telah memberikan izin akses bank.
          </p>
          <AppLink
            to="/masuk"
            className="clearday-btn-primary mt-6 inline-flex h-12 items-center rounded-[10px] px-6 text-[15px] font-bold"
          >
            Masuk Akun
          </AppLink>
        </div>
      </main>
    );
  }

  const counts = data?.counts || {
    waiting_count: 0,
    approved_count: 0,
    revision_count: 0,
    rejected_count: 0,
    consented_total: 0,
  };

  return (
    <div className="siaga-dashboard-backdrop min-h-[calc(100vh-72px)]">
    <main id="main-workspace" className="mx-auto max-w-[1312px] px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="siaga-page-h1">
            Verifikasi Pengajuan KUR Mitra Bank
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-[15px] leading-relaxed text-[#8793A8] sm:text-[16px]">
            Hanya menampilkan UMKM yang mengizinkan berbagi Dossier KUR; transaksi harian mentah tetap privat
          </p>
        </div>

        <AppLink
          to="/pembina"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-[#27406B] bg-[#16294A] px-5 text-[14px] font-semibold text-[#EEF1F6] transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1F3963] hover:text-[#8FB4E3]"
        >
          Lihat Statistik Wilayah
        </AppLink>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-[14px] border border-[#FCA5A5]/30 bg-[#3D1522] px-4 py-3 text-[14px] font-medium text-[#FCA5A5]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 rounded-[20px] border border-[#27406B] bg-[#16294A] p-8 text-[14px] text-[#8793A8]">
          Memuat antrean Dossier KUR yang diizinkan pemilik UMKM...
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {data?.summary_note && (
            <div className="rounded-[20px] border border-[#34D399]/30 bg-[#0D3B2E]/85 p-6">
              <p className="text-[13px] font-semibold text-[#6EE7B7]">
                Ringkasan antrean analis KUR
              </p>
              <p className="mt-1.5 max-w-[65ch] text-[14px] leading-relaxed text-[#EEF1F6]">{data.summary_note}</p>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Menunggu Peninjauan</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#8FB4E3]">
                {counts.waiting_count}
              </dd>
            </div>
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Disetujui Bank</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#6EE7B7]">
                {counts.approved_count}
              </dd>
            </div>
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Revisi / Belum Disetujui</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#FCA5A5]">
                {counts.revision_count + counts.rejected_count}
              </dd>
            </div>
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Total Memberi Izin Akses</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#EEF1F6]">
                {counts.consented_total}
              </dd>
            </div>
          </dl>

          {(data?.submissions || []).length === 0 ? (
            <ScrollFadeUp className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-8 text-center text-[14px] leading-relaxed text-[#8793A8]">
              Belum ada UMKM yang mengaktifkan izin akses bank. Pemilik UMKM dapat menyalakannya dari
              menu Profil Usaha, Legalitas &amp; Izin Bank.
            </ScrollFadeUp>
          ) : (
            <ScrollFadeUp delay={0.06} className="overflow-x-auto rounded-[20px] border border-[#27406B] bg-[#16294A]">
              <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#27406B] bg-[#10223F] text-[12px] font-semibold text-[#8793A8]">
                    <th className="px-6 py-3.5">Nama Usaha &amp; Pemilik</th>
                    <th className="px-4 py-3.5">Kecamatan &amp; Sektor</th>
                    <th className="px-4 py-3.5">Skor &amp; Rasio Cicilan</th>
                    <th className="px-4 py-3.5">Plafon Pengajuan</th>
                    <th className="px-4 py-3.5">Status Bank</th>
                    <th className="px-6 py-3.5 text-right">Aksi Analis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27406B]">
                  {data.submissions.map((sub) => {
                    const bMeta =
                      BANK_REVIEW_META[sub.bank_status] || BANK_REVIEW_META.MENUNGGU_REVIEW;
                    const gMeta =
                      READINESS_GRADE_META[sub.readiness_grade] || READINESS_GRADE_META.SIAP;
                    return (
                      <tr key={sub.umkm_id} className="hover:bg-[#1B3259]/75">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#EEF1F6]">{sub.business_name}</p>
                          <p className="mt-0.5 text-[12px] tabular-nums text-[#8793A8]">
                            {sub.owner_name} | Legalitas {sub.legal_completeness_count}/3
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-[#EEF1F6]">{sub.district}</p>
                          <p className="mt-0.5 text-[12px] text-[#8793A8]">{sub.sector}</p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold tabular-nums text-[#EEF1F6]">
                              {sub.readiness_score}/100
                            </span>
                            <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium tabular-nums ${gMeta.lightBadgeClass}`}>
                              DSR {formatPercent(sub.dsr_percent)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 font-semibold tabular-nums text-[#EEF1F6]">
                          {formatIdr(sub.dossier_plafon || sub.target_plafon)}{' '}
                          <span className="text-[12px] font-normal text-[#8793A8]">
                            ({sub.dossier_tenor || sub.target_tenor} bln)
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${bMeta.badgeClass}`}>
                            {bMeta.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openReviewModal(sub)}
                            className="clearday-btn-primary inline-flex min-h-[40px] items-center rounded-[10px] px-4 text-[13px] font-bold"
                          >
                            Review Berkas
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ScrollFadeUp>
          )}
        </div>
      )}

      {/* Modal Review Pengajuan KUR */}
      <AnimatePresence>
        {selected && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bank-review-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E1C]/75 px-4 py-6 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              className="clearday-float-shadow w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8"
              style={{ maxHeight: 'calc(100vh - 2rem)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex h-6 items-center rounded-full bg-[#0D3B2E] px-2.5 text-[12px] font-semibold text-[#6EE7B7] ring-1 ring-[#34D399]/30">
                    Izin Akses Bank Aktif
                  </span>
                  <h2 id="bank-review-modal-title" className="mt-2 text-[22px] font-bold leading-[1.2] tracking-[0.01em] text-[#EEF1F6]">
                    Dossier KUR: {selected.business_name}
                  </h2>
                  <p className="mt-1 text-[13px] text-[#8793A8]">
                    Pemilik: {selected.owner_name} | Kec. {selected.district} | Sektor: {selected.sector}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Tutup dialog review bank"
                  onClick={() => setSelected(null)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[#27406B] bg-[#0C1B33] text-[#EEF1F6] hover:bg-[#1F3963]"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4 text-[13px] sm:grid-cols-4">
                <div className="rounded-[14px] bg-[#0C1B33] p-3.5 ring-1 ring-[#27406B]">
                  <dt className="text-[#8793A8]">Skor Kesiapan</dt>
                  <dd className="mt-1 text-[18px] font-bold tracking-[-0.02em] tabular-nums text-[#8FB4E3]">
                    {selected.readiness_score}/100
                  </dd>
                </div>
                <div className="rounded-[14px] bg-[#0C1B33] p-3.5 ring-1 ring-[#27406B]">
                  <dt className="text-[#8793A8]">Rasio DSR</dt>
                  <dd className="mt-1 text-[18px] font-bold tracking-[-0.02em] tabular-nums text-[#EEF1F6]">
                    {formatPercent(selected.dsr_percent)}
                  </dd>
                </div>
                <div className="rounded-[14px] bg-[#0C1B33] p-3.5 ring-1 ring-[#27406B]">
                  <dt className="text-[#8793A8]">Laba Bersih / Bln</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-[#6EE7B7]">
                    {formatIdr(selected.monthly_net_profit)}
                  </dd>
                </div>
                <div className="rounded-[14px] bg-[#0C1B33] p-3.5 ring-1 ring-[#27406B]">
                  <dt className="text-[#8793A8]">Rekomendasi Plafon</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-[#EEF1F6]">
                    {formatIdr(selected.recommended_plafon)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
                <span className={`inline-flex h-6 items-center rounded-full px-3 font-medium ${selected.has_nib ? 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30' : 'bg-[#0C1B33] text-[#8793A8] ring-1 ring-[#27406B]'}`}>
                  NIB: {selected.has_nib ? 'Ada' : 'Belum'}
                </span>
                <span className={`inline-flex h-6 items-center rounded-full px-3 font-medium ${selected.has_pirt ? 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30' : 'bg-[#0C1B33] text-[#8793A8] ring-1 ring-[#27406B]'}`}>
                  P-IRT/Merek: {selected.has_pirt ? 'Ada' : 'Belum'}
                </span>
                <span className={`inline-flex h-6 items-center rounded-full px-3 font-medium ${selected.has_halal ? 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30' : 'bg-[#0C1B33] text-[#8793A8] ring-1 ring-[#27406B]'}`}>
                  Halal: {selected.has_halal ? 'Ada' : 'Belum'}
                </span>
              </div>

              <div className="mt-4 rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-4 text-[13px] text-[#EEF1F6]">
                <p className="font-semibold">
                  Ringkasan Dossier KUR{' '}
                  {selected.dossier_approved_at
                    ? `(Disetujui Pemilik: ${formatDateTimeId(selected.dossier_approved_at)})`
                    : '(Menunggu persetujuan akhir Dossier pemilik usaha)'}
                </p>
                <p className="mt-1.5 max-w-[65ch] leading-relaxed text-[#8793A8]">
                  {selected.dossier_narrative ||
                    'Pemilik usaha telah menyalakan izin akses bank, namun belum menuntaskan persetujuan akhir Dossier pemilik usaha.'}
                </p>
              </div>

              <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="bank-status-select" className="text-[13px] font-medium text-[#EEF1F6]">
                      Keputusan Bank
                    </label>
                    <select
                      id="bank-status-select"
                      value={reviewStatus}
                      onChange={(e) => setReviewStatus(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-3.5 text-[15px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    >
                      <option value="DISETUJUI_BANK">Disetujui Bank</option>
                      <option value="PERLU_REVISI">Perlu Revisi Berkas</option>
                      <option value="DITOLAK_BANK">Belum Disetujui</option>
                      <option value="MENUNGGU_REVIEW">Menunggu Review</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="bank-plafon-input" className="text-[13px] font-medium text-[#EEF1F6]">
                      Plafon Disetujui (Rp)
                    </label>
                    <input
                      id="bank-plafon-input"
                      type="number"
                      min="1000000"
                      max="500000000"
                      step="1"
                      required
                      value={reviewPlafon}
                      onChange={(e) => setReviewPlafon(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-3.5 text-[15px] tabular-nums text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="bank-tenor-select" className="text-[13px] font-medium text-[#EEF1F6]">
                      Tenor Disetujui
                    </label>
                    <select
                      id="bank-tenor-select"
                      value={reviewTenor}
                      onChange={(e) => setReviewTenor(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-3.5 text-[15px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    >
                      {TENOR_OPTIONS.map((m) => (
                        <option key={m} value={String(m)}>
                          {m} Bulan
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="bank-note-input" className="text-[13px] font-medium text-[#EEF1F6]">
                    Catatan Analis KUR untuk Pemilik UMKM
                  </label>
                  <textarea
                    id="bank-note-input"
                    rows={3}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Tuliskan catatan verifikasi rasio DSR, kelengkapan NIB, atau syarat pencairan..."
                    className="mt-1.5 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-3.5 text-[15px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#27406B] bg-[#0C1B33] px-5 text-[14px] font-medium text-[#EEF1F6] hover:bg-[#1F3963]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingReview}
                    className="clearday-btn-primary inline-flex h-12 items-center justify-center rounded-[10px] px-6 text-[14px] font-bold"
                  >
                    {savingReview ? 'Menyimpan' : 'Simpan Keputusan Verifikasi'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
    </div>
  );
}
