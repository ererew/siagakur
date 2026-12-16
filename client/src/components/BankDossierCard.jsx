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
      className="rounded-lg border border-[#DDD7CC] bg-[#FFFFFF] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="heading-dossier" className="text-lg font-bold text-[#18221F]">
            Dossier KUR Siap-Bank
          </h2>
          <p className="mt-1 text-xs text-[#4A5550]">
            Ringkasan resmi pengajuan kredit untuk diserahkan ke petugas bank penyalur KUR.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-mono text-xs font-semibold ${
            isUnlocked
              ? 'bg-[#0F5132] text-[#FFFFFF]'
              : 'border border-[#B45309] bg-[#FEF3C7] text-[#78350F]'
          }`}
        >
          {isUnlocked ? 'TERBUKA (APPROVED)' : 'TERKUNCI'}
        </span>
      </div>

      {!isUnlocked ? (
        <div className="mt-4 rounded-md border border-[#8C857B] bg-[#F7F5F0] p-4">
          <div className="flex items-start gap-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="mt-0.5 h-5 w-5 shrink-0 text-[#78350F]"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <div>
              <h3 className="text-sm font-bold text-[#18221F]">
                Dossier Masih Terkunci Sebelum Persetujuan Pemilik
              </h3>
              <p className="mt-1 text-sm text-[#4A5550]">
                {latestProposal?.status === 'PENDING_HUMAN'
                  ? 'Proposal audit sudah tersedia pada status PENDING_HUMAN. Selesaikan verifikasi transaksi prive dan klik "Setujui Dossier KUR" di panel HITL untuk menerbitkan laporan ini.'
                  : 'Jalankan audit agen pada panel HITL, tinjau transaksi yang ditandai, lalu berikan persetujuan eksplisit pemilik usaha.'}
              </p>
              <a
                href="#panel-hitl"
                className="mt-3 inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#18221F] transition-colors hover:bg-[#F2EFE9]"
              >
                Buka Panel Persetujuan HITL
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="rounded-md border border-[#0F5132]/40 bg-[#E7F3EC] p-3.5 text-xs text-[#0B3D26]">
            <p className="font-bold">
              Dossier Terverifikasi dan Disetujui Pemilik Usaha
            </p>
            <p className="mt-0.5 font-mono">
              Waktu Persetujuan: {formatDateTimeId(dossier.approved_at)} | Sumber Narasi: {dossier.narrative_source}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-3 border-y border-[#DDD7CC] py-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#4A5550]">Nama Usaha / Pemilik</dt>
              <dd className="mt-0.5 font-semibold text-[#18221F]">
                {dossier.business_name} ({dossier.owner_name})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4A5550]">Sektor Usaha</dt>
              <dd className="mt-0.5 font-semibold text-[#18221F]">{dossier.sector}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#4A5550]">Plafon dan Tenor Diajukan</dt>
              <dd className="mt-0.5 font-mono font-bold text-[#18221F] tabular-nums">
                {formatIdr(dossier.requested_plafon)} / {dossier.requested_tenor} bulan
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4A5550]">Estimasi Angsuran dan DSR</dt>
              <dd className="mt-0.5 font-mono font-bold text-[#0B3D26] tabular-nums">
                {formatIdr(dossier.monthly_installment)}/bln ({formatPercent(dossier.dsr_percent)})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4A5550]">Omzet / Beban / Prive Tercatat</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-[#18221F] tabular-nums">
                {formatIdr(dossier.total_income)} / {formatIdr(dossier.total_expense)} / {formatIdr(dossier.total_prive)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4A5550]">Skor Kesiapan / Laba Bersih Bulanan</dt>
              <dd className="mt-0.5 font-mono font-bold text-[#0F5132] tabular-nums">
                {dossier.readiness_score}/100 ({formatIdr(dossier.monthly_net_profit)}/bln)
              </dd>
            </div>
          </dl>

          <div className="rounded-md bg-[#F7F5F0] p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#4A5550]">
              Ringkasan Evaluasi Kelayakan
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#18221F]">
              {dossier.executive_summary}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[#4A5550]">
              Rekomendasi kapasitas aman: {formatIdr(dossier.recommended_plafon)} ({dossier.recommended_tenor} bulan)
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B3D26]"
            >
              Cetak / Simpan PDF
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
