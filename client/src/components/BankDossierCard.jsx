import { AnimatePresence, motion } from 'motion/react';
import {
  formatDateTimeId,
  formatIdr,
  formatPercent,
} from '../utils/formatters.js';

export default function BankDossierCard({ dossier, latestProposal }) {
  const isUnlocked = Boolean(dossier && dossier.unlocked);

  return (
    <section
      id="bank-dossier-section"
      aria-labelledby="heading-dossier"
      className="rounded-[28px] bg-[#EEF2F8] p-2"
    >
      <div
        className={`rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-7 ${
          isUnlocked ? 'clearday-card-wash' : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2
              id="heading-dossier"
              className="text-[20px] font-semibold leading-[1.3] tracking-[-0.01em] text-[#0B1220]"
            >
              Dossier KUR Siap-Bank
            </h2>
            <p className="mt-1 text-[13px] text-[#5A6475]">
              Ringkasan resmi pengajuan kredit untuk petugas bank penyalur KUR.
            </p>
          </div>

          <span
            className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${
              isUnlocked
                ? 'bg-[#DFF5E4] text-[#176B39]'
                : 'bg-[#EEF2F8] text-[#5A6475]'
            }`}
          >
            {isUnlocked ? 'TERBUKA (APPROVED)' : 'TERKUNCI'}
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {!isUnlocked ? (
            <motion.div
              key="dossier-locked"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 rounded-[14px] bg-[#EEF2F8] p-5"
            >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#1257E3] text-[#FFFFFF]"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <rect x="4" y="9" width="12" height="8" rx="2" />
                  <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
                </svg>
              </span>

              <div className="min-w-0">
                <h3 className="text-[16px] font-semibold text-[#0B1220]">
                  Dossier Masih Terkunci Sebelum Persetujuan Pemilik
                </h3>
                <p className="mt-1 text-[14px] leading-[1.55] text-[#5A6475]">
                  {latestProposal?.status === 'PENDING_HUMAN'
                    ? 'Proposal audit sudah berada pada status PENDING_HUMAN. Selesaikan verifikasi transaksi prive dan klik "Setujui Dossier KUR" di panel HITL.'
                    : 'Jalankan audit agen pada panel HITL, tinjau transaksi yang ditandai, lalu berikan persetujuan eksplisit pemilik usaha.'}
                </p>

                <a
                  href="#panel-hitl"
                  className="wayfarer-arrow-link group mt-3 inline-flex min-h-[44px] items-center text-[15px] font-medium text-[#1257E3] underline-offset-4 hover:text-[#0E46BD] hover:underline"
                >
                  <span>Buka Panel Persetujuan HITL</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="M4 10h12M11 5l5 5-5 5" />
                  </svg>
                </a>
              </div>
            </div>
            </motion.div>
          ) : (
            <motion.div
              key="dossier-unlocked"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 space-y-4"
            >
            <div className="rounded-[14px] bg-[#DFF5E4] p-3.5 text-[13px] text-[#176B39]">
              <p className="font-semibold">
                Dossier Terverifikasi dan Disetujui Pemilik Usaha
              </p>
              <p className="mt-0.5">
                Waktu Persetujuan: {formatDateTimeId(dossier.approved_at)} | Sumber Narasi: {dossier.narrative_source}
              </p>
            </div>

            <dl className="divide-y divide-[#0B1220]/8 rounded-[14px] border border-[#0B1220]/8 bg-[#FFFFFF] px-4">
              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-[14px] text-[#5A6475]">Usaha / Pemilik</dt>
                <dd className="text-[14px] font-medium text-[#0B1220]">
                  {dossier.business_name} ({dossier.owner_name})
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-[14px] text-[#5A6475]">Sektor Usaha</dt>
                <dd className="text-[14px] font-medium text-[#0B1220]">{dossier.sector}</dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-[14px] text-[#5A6475]">Plafon dan Tenor</dt>
                <dd className="text-[14px] font-semibold text-[#0B1220] tabular-nums">
                  {formatIdr(dossier.requested_plafon)} / {dossier.requested_tenor} bulan
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-[14px] text-[#5A6475]">Angsuran dan DSR</dt>
                <dd className="text-[14px] font-semibold text-[#176B39] tabular-nums">
                  {formatIdr(dossier.monthly_installment)}/bln ({formatPercent(dossier.dsr_percent)})
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-[14px] text-[#5A6475]">Omzet / Beban / Prive</dt>
                <dd className="text-[13px] font-medium text-[#0B1220] tabular-nums">
                  {formatIdr(dossier.total_income)} / {formatIdr(dossier.total_expense)} / {formatIdr(dossier.total_prive)}
                </dd>
              </div>
              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-[14px] text-[#5A6475]">Skor dan Laba Bulanan</dt>
                <dd className="text-[14px] font-semibold text-[#1257E3] tabular-nums">
                  {dossier.readiness_score}/100 ({formatIdr(dossier.monthly_net_profit)}/bln)
                </dd>
              </div>
            </dl>

            <div className="rounded-[14px] bg-[#EEF2F8] p-4">
              <h3 className="text-[13px] font-semibold text-[#5A6475]">
                Ringkasan Evaluasi Kelayakan
              </h3>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-[#0B1220]">
                {dossier.executive_summary}
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[13px] text-[#5A6475] tabular-nums">
                Rekomendasi aman: {formatIdr(dossier.recommended_plafon)} ({dossier.recommended_tenor} bulan)
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="clearday-btn-primary group inline-flex h-12 w-full items-center justify-between gap-4 rounded-full pl-6 pr-2 text-[15px] font-medium sm:w-auto"
              >
                <span>Cetak / Simpan PDF</span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF] text-[#1257E3]"
                >
                  <svg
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
                </span>
              </button>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
