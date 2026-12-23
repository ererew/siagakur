import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  TX_TYPE_META,
  formatDateId,
  formatDateTimeId,
  formatIdr,
  formatPercent,
} from '../utils/formatters.js';

function deriveCapacityStatus(dossier) {
  const monthlyNetProfit = Number(dossier?.monthly_net_profit ?? 0);
  const dsr = Number(dossier?.dsr_percent ?? 0);
  const score = Number(dossier?.readiness_score ?? 0);

  if (monthlyNetProfit <= 0) {
    return {
      label: 'Belum Memenuhi Kapasitas',
      detail: 'Laba bersih operasional bulanan belum positif',
      badgeClass: 'border border-[#F5B5B5] bg-[#FEE2E2] text-[#B91C1C]',
      guidance:
        'Laba bersih operasional rata-rata bulanan tercatat belum positif setelah pemisahan beban usaha, sehingga belum tersedia ruang angsuran kredit yang sehat.',
    };
  }

  if (dsr > 35) {
    return {
      label: 'Belum Memenuhi Ambang DSR',
      detail: 'Rasio DSR melebihi batas kehati-hatian 35,00%',
      badgeClass: 'border border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]',
      guidance:
        'Estimasi angsuran melampaui ambang kehati-hatian DSR 35,00% dari laba bersih bulanan. Disarankan menurunkan plafon atau memperpanjang tenor sesuai rekomendasi kapasitas aman.',
    };
  }

  if (score < 65) {
    return {
      label: 'Perlu Evaluasi Ulang',
      detail: 'DSR aman, namun skor kesiapan di bawah 65/100',
      badgeClass: 'border border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]',
      guidance:
        'Rasio angsuran berada dalam ambang aman DSR maksimal 35,00%, namun konsistensi pencatatan kas atau proporsi pengeluaran pribadi (prive) masih perlu diperbaiki.',
    };
  }

  if (score >= 80) {
    return {
      label: 'Layak (Kapasitas Sangat Sehat)',
      detail: 'Memenuhi ambang DSR <= 35,00% dan skor >= 80/100',
      badgeClass: 'border border-[#A7DFC7] bg-[#E6F6EF] text-[#0F6B4A]',
      guidance:
        'Estimasi angsuran berada jauh di dalam batas aman DSR maksimal 35,00% dengan arus kas operasional yang konsisten serta terpisah dari pengeluaran pribadi.',
    };
  }

  return {
    label: 'Layak Diajukan',
    detail: 'Memenuhi ambang aman DSR maks. 35,00%',
    badgeClass: 'border border-[#B8C6D8] bg-[#DCE5F0] text-[#1E3E72]',
    guidance:
      'Estimasi angsuran memenuhi ambang kehati-hatian DSR maksimal 35,00% dan transaksi pengeluaran pribadi telah dipisahkan dari beban operasional usaha.',
  };
}

function buildDocumentId(latestProposal, dossier) {
  const approvedDate = dossier?.approved_at ? new Date(dossier.approved_at) : new Date();
  const year = Number.isNaN(approvedDate.getTime())
    ? new Date().getFullYear()
    : approvedDate.getFullYear();
  const seq = String(latestProposal?.id || 1).padStart(4, '0');
  return `SK-KUR-${year}-${seq}`;
}

export default function BankDossierCard({
  dossier,
  latestProposal,
  profile = null,
  evaluation = null,
  transactions = [],
}) {
  const isUnlocked = Boolean(dossier && dossier.unlocked);
  const [printedAtIso, setPrintedAtIso] = useState(() => new Date().toISOString());

  function handlePrintDossier() {
    setPrintedAtIso(new Date().toISOString());
    window.requestAnimationFrame(() => {
      window.print();
    });
  }

  const capacityStatus = isUnlocked ? deriveCapacityStatus(dossier) : null;
  const documentId = isUnlocked ? buildDocumentId(latestProposal, dossier) : '-';
  const districtLabel = dossier?.district || profile?.district || '-';
  const addressLabel = profile?.address && String(profile.address).trim() ? profile.address : '-';
  const interestRate = Number(
    evaluation?.annual_interest_rate ?? profile?.annual_interest_rate ?? 6
  );

  const isSnapshotAligned = Boolean(
    isUnlocked &&
      evaluation &&
      Number(evaluation.total_income) === Number(dossier.total_income) &&
      Number(evaluation.total_expense) === Number(dossier.total_expense) &&
      Number(evaluation.total_prive) === Number(dossier.total_prive)
  );

  const periodLabel = isSnapshotAligned && evaluation?.months_recorded
    ? `${evaluation.months_recorded} bulan tercatat (${evaluation.total_transactions} transaksi)`
    : dossier?.approved_at
      ? `Snapshot terverifikasi s.d. ${formatDateId(dossier.approved_at)}`
      : 'Periode pembukuan aktif';

  const legalBadges = isUnlocked
    ? [
        { name: 'NIB', active: Boolean(dossier.has_nib) },
        { name: 'P-IRT', active: Boolean(dossier.has_pirt) },
        { name: 'Halal', active: Boolean(dossier.has_halal) },
      ]
    : [];

  const estimatedTax = Number(evaluation?.estimated_pph_final ?? 0);
  const taxSignalText = evaluation
    ? estimatedTax > 0
      ? `Melewati ambang bebas pajak (estimasi PPh Final 0,5%: ${formatIdr(estimatedTax)}).`
      : 'Di bawah ambang bebas pajak (omzet tahun berjalan <= Rp 500.000.000).'
    : 'Diestimasi terpisah pada tab Laporan Laba Rugi & Pajak.';

  const printableTransactions = Array.isArray(transactions) ? transactions : [];

  return (
    <section
      id="bank-dossier-section"
      aria-labelledby="heading-dossier"
      className="rounded-[28px] bg-[#E4EEF8] p-2 ring-1 ring-[#CFDEEE]"
    >
      <div
        className={`dossier-surface rounded-[20px] border border-[#CFDEEE] bg-[#FFFFFF] p-5 sm:p-7 ${
          isUnlocked ? 'clearday-card-wash' : ''
        }`}
      >
        {/* Header Layar */}
        <div className="no-print flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2
              id="heading-dossier"
              className="text-[22px] font-bold leading-[1.2] tracking-[0.01em] text-[#102341]"
            >
              Dossier KUR Siap-Bank
            </h2>
            <p className="mt-1 text-[13px] text-[#4F6482]">
              Paket dokumen pengajuan KUR beserta lampiran transaksi tercatat.
            </p>
          </div>

          <span
            className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${
              isUnlocked
                ? 'bg-[#E6F6EF] text-[#0F6B4A] ring-1 ring-[#A7DFC7]'
                : 'bg-[#EEF4FB] text-[#4F6482] ring-1 ring-[#CFDEEE]'
            }`}
          >
            {isUnlocked ? 'TERBUKA' : 'TERKUNCI'}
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
              className="mt-5 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB] p-5"
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#DCE5F0] text-[#1E3E72]"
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
                  <h3 className="text-[17px] font-bold text-[#102341]">
                    Dossier Masih Terkunci Sebelum Persetujuan Pemilik
                  </h3>
                  <p className="mt-1 text-[14px] leading-[1.55] text-[#4F6482]">
                    {latestProposal?.status === 'PENDING_HUMAN'
                      ? 'Proposal audit sudah siap ditinjau. Verifikasi transaksi prive lalu klik "Setujui Dossier KUR".'
                      : 'Jalankan audit kelayakan, tinjau transaksi yang ditandai, lalu berikan persetujuan Anda.'}
                  </p>

                  <a
                    href="#panel-hitl"
                    className="no-print wayfarer-arrow-link group mt-3 inline-flex min-h-[44px] items-center text-[15px] font-semibold text-[#1E3E72] underline-offset-4 hover:text-[#102341] hover:underline"
                  >
                    <span>Buka Panel Persetujuan</span>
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
              className="mt-4 print:mt-0"
            >
              {/* TAMPILAN LAYAR (Ringkas di Sidebar Workspace) */}
              <div className="no-print space-y-3.5">
                {/* Blok Identitas Dokumen */}
                <div className="rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB] p-3.5">
                  <div className="grid grid-cols-1 gap-2.5 text-[12px] sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[#4F6482]">ID Ringkasan</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#102341] tabular-nums">
                        {documentId}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#4F6482]">Tanggal Cetak</p>
                      <p className="mt-0.5 font-semibold text-[#102341] tabular-nums">
                        {formatDateTimeId(printedAtIso)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#4F6482]">Profil Usaha</p>
                      <p className="mt-0.5 font-semibold text-[#102341]">
                        {dossier.business_name} (Kec. {districtLabel})
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#4F6482]">Periode Data</p>
                      <p className="mt-0.5 font-semibold text-[#102341] tabular-nums">
                        {periodLabel}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bagian 1: Ringkasan Profil & Status Evaluasi */}
                <section
                  aria-label="Bagian 1 Ringkasan Profil dan Status Evaluasi"
                  className="rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/85 p-4"
                >
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#1E3E72]">
                    Bagian 1: Ringkasan Profil & Status Evaluasi
                  </h3>

                  <div className="mt-2.5 grid grid-cols-1 gap-2.5">
                    <div className="rounded-[12px] border border-[#CFDEEE] bg-[#FFFFFF] p-3">
                      <p className="text-[11px] font-medium text-[#4F6482]">
                        Status Verifikasi Dokumen
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full border border-[#A7DFC7] bg-[#E6F6EF] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F6B4A]">
                          Disetujui Pemilik Usaha
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-[#4F6482] tabular-nums">
                        Waktu Persetujuan: {formatDateTimeId(dossier.approved_at)}
                      </p>
                    </div>

                    <div className="rounded-[12px] border border-[#CFDEEE] bg-[#FFFFFF] p-3">
                      <p className="text-[11px] font-medium text-[#4F6482]">
                        Status Kelayakan Kapasitas
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${capacityStatus.badgeClass}`}
                        >
                          {capacityStatus.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-[#4F6482] tabular-nums">
                        Skor Kesiapan:{' '}
                        <strong className="font-semibold text-[#102341]">
                          {dossier.readiness_score}/100
                        </strong>{' '}
                        | DSR:{' '}
                        <strong className="font-semibold text-[#102341]">
                          {formatPercent(dossier.dsr_percent)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <dl className="mt-3 divide-y divide-[#CFDEEE] border-t border-[#CFDEEE] pt-1 text-[13px]">
                    <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:items-center">
                      <dt className="text-[#4F6482]">Usaha & Pemilik</dt>
                      <dd className="font-semibold text-[#102341] sm:text-right">
                        {dossier.business_name} ({dossier.owner_name})
                      </dd>
                    </div>
                    <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:items-center">
                      <dt className="text-[#4F6482]">Sektor & Wilayah</dt>
                      <dd className="font-medium text-[#102341] sm:text-right">
                        {dossier.sector} | Kec. {districtLabel}
                      </dd>
                    </div>
                    <div className="flex flex-col justify-between gap-1 py-2 sm:flex-row sm:items-center">
                      <dt className="text-[#4F6482]">Legalitas Tercatat</dt>
                      <dd className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                        {legalBadges.map((item) => (
                          <span
                            key={item.name}
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              item.active
                                ? 'border-[#A7DFC7] bg-[#E6F6EF] text-[#0F6B4A]'
                                : 'border-[#CFDEEE] bg-[#FFFFFF] text-[#4F6482]'
                            }`}
                          >
                            {item.name}: {item.active ? 'Ada' : 'Belum'}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Bagian 2: Metrik Keuangan Utama */}
                <section
                  aria-label="Bagian 2 Metrik Keuangan Utama"
                  className="rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/85 p-4"
                >
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#1E3E72]">
                    Bagian 2: Metrik Keuangan Utama
                  </h3>

                  <div className="mt-2.5 grid grid-cols-1 gap-3">
                    <div className="rounded-[12px] border border-[#CFDEEE] bg-[#FFFFFF] p-3">
                      <p className="text-[12px] font-semibold text-[#102341]">
                        A. Ringkasan Arus Kas & Laba
                      </p>
                      <dl className="mt-1.5 divide-y divide-[#CFDEEE] text-[13px]">
                        <div className="flex items-center justify-between gap-2 py-1.5">
                          <dt className="text-[#4F6482]">Omzet Usaha</dt>
                          <dd className="font-semibold text-[#102341] tabular-nums">
                            {formatIdr(dossier.total_income)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-1.5">
                          <dt className="text-[#4F6482]">Beban Operasional</dt>
                          <dd className="font-semibold text-[#102341] tabular-nums">
                            {formatIdr(dossier.total_expense)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-1.5">
                          <dt className="text-[#4F6482]">Prive (Terpisah)</dt>
                          <dd className="font-semibold text-[#B91C1C] tabular-nums">
                            {formatIdr(dossier.total_prive)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2">
                          <dt className="font-semibold text-[#102341]">Laba Bersih / Bulan</dt>
                          <dd className="font-bold text-[#0F6B4A] tabular-nums">
                            {formatIdr(dossier.monthly_net_profit)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-[12px] border border-[#CFDEEE] bg-[#FFFFFF] p-3">
                      <p className="text-[12px] font-semibold text-[#102341]">
                        B. Pengajuan KUR &amp; Rasio Cicilan (DSR)
                      </p>
                      <dl className="mt-1.5 divide-y divide-[#CFDEEE] text-[13px]">
                        <div className="flex items-center justify-between gap-2 py-1.5">
                          <dt className="text-[#4F6482]">Plafon Pengajuan</dt>
                          <dd className="font-semibold text-[#102341] tabular-nums">
                            {formatIdr(dossier.requested_plafon)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-1.5">
                          <dt className="text-[#4F6482]">Tenor & Bunga</dt>
                          <dd className="font-semibold text-[#102341] tabular-nums">
                            {dossier.requested_tenor} bln · {formatPercent(interestRate)} p.a.
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-1.5">
                          <dt className="text-[#4F6482]">Estimasi Angsuran</dt>
                          <dd className="font-semibold text-[#102341] tabular-nums">
                            {formatIdr(dossier.monthly_installment)}/bln
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2">
                          <dt className="font-semibold text-[#102341]">Rasio Cicilan / DSR (Maks. 35%)</dt>
                          <dd
                            className={`font-bold tabular-nums ${
                              Number(dossier.dsr_percent) <= 35 ? 'text-[#0F6B4A]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {formatPercent(dossier.dsr_percent)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </section>

                {/* Bagian 3: Catatan Risiko & Rekomendasi */}
                <section
                  aria-label="Bagian 3 Catatan Risiko dan Rekomendasi Kapasitas"
                  className="rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB] p-4"
                >
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#1E3E72]">
                    Bagian 3: Catatan Risiko & Rekomendasi
                  </h3>
                  <p className="mt-2 text-[13px] leading-[1.55] text-[#102341]">
                    {dossier.executive_summary}
                  </p>
                  <p className="mt-2 text-[12px] leading-[1.5] text-[#4F6482]">
                    Rekomendasi aman (DSR maks. 35%):{' '}
                    <strong className="font-semibold text-[#102341] tabular-nums">
                      {formatIdr(dossier.recommended_plafon)} ({dossier.recommended_tenor} bulan)
                    </strong>
                    . Lampiran cetak otomatis menyertakan{' '}
                    <strong className="font-semibold text-[#102341] tabular-nums">
                      {printableTransactions.length} rincian transaksi tercatat
                    </strong>
                    .
                  </p>
                </section>

                {/* Bagian 4: Persetujuan & Disclaimer Ringkas */}
                <section
                  aria-label="Bagian 4 Persetujuan Pemeriksa dan Catatan Keterbukaan"
                  className="rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/85 p-4"
                >
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#1E3E72]">
                    Bagian 4: Persetujuan & Catatan Keterbukaan
                  </h3>
                  <p className="mt-1.5 text-[12px] text-[#102341]">
                    Disetujui oleh <strong className="font-semibold">{dossier.owner_name}</strong>{' '}
                    (Pemilik Usaha) pada{' '}
                    <span className="tabular-nums">{formatDateTimeId(dossier.approved_at)}</span>.
                  </p>
                  <p className="mt-2 text-[11.5px] leading-[1.5] text-[#4F6482]">
                    Dokumen ini merupakan hasil simulasi dan evaluasi mandiri berbasis catatan kas
                    pengguna di SiagaKur, bukan keputusan persetujuan kredit resmi bank penyalur KUR
                    maupun pengesahan atau sertifikasi resmi OJK.
                  </p>
                </section>

                {/* Detail Teknis & Tombol Cetak */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <details className="text-[12px] text-[#4F6482]">
                    <summary className="inline-flex min-h-[36px] items-center font-medium text-[#4F6482] hover:text-[#102341] hover:underline">
                      Detail Teknis
                    </summary>
                    <p className="mt-1 rounded-[10px] border border-[#CFDEEE] bg-[#EEF4FB] px-3 py-1.5 font-mono text-[12px] text-[#102341] tabular-nums">
                      ID Proposal: #{latestProposal?.id || '-'} | Status: APPROVED | Sumber Narasi:{' '}
                      {dossier.narrative_source}
                    </p>
                  </details>

                  <button
                    type="button"
                    onClick={handlePrintDossier}
                    className="clearday-btn-primary group inline-flex h-12 w-full items-center justify-between gap-4 rounded-[10px] pl-5 pr-2 text-[15px] font-bold sm:w-auto"
                  >
                    <span>Cetak / Simpan PDF</span>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-[#EEF4FB] text-[#1E3E72]"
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
              </div>

              {/* ===================================================================== */}
              {/* DOKUMEN CETAK / PDF RESMI: PAKET DOKUMEN PENGAJUAN KUR (A4 MULTI-PAGE) */}
              {/* ===================================================================== */}
              <article className="print-only text-[#0F172A]">
                {/* Kop Judul Bersih ala Paket Dokumen Pengajuan KUR */}
                <header className="dossier-print-block mb-4">
                  <h1 className="text-[17pt] font-bold leading-tight text-[#0F172A]">
                    Paket Dokumen Pengajuan KUR
                  </h1>
                  <p className="dossier-muted mt-1 text-[9.5pt] tabular-nums">
                    Dibuat oleh SiagaKur · {formatDateId(printedAtIso)} · ID Ringkasan:{' '}
                    <strong className="font-semibold text-[#0F172A]">{documentId}</strong>
                  </p>
                </header>

                {/* Bagian 1: Profil Usaha & Status Evaluasi */}
                <section className="dossier-print-block mb-4">
                  <h2 className="text-[11pt] font-bold text-[#0F172A]">
                    1. Profil Usaha & Status Evaluasi
                  </h2>
                  <div className="mt-1.5 space-y-1 text-[9.5pt]">
                    <p>
                      Nama usaha: <strong className="font-semibold">{dossier.business_name}</strong>{' '}
                      (Pemilik: {dossier.owner_name})
                    </p>
                    <p>Kategori / Sektor: {dossier.sector}</p>
                    <p>
                      Kecamatan: {districtLabel} · Alamat: {addressLabel}
                    </p>
                    <p>
                      Legalitas tercatat: NIB ({dossier.has_nib ? 'Ada' : 'Belum'}) · P-IRT (
                      {dossier.has_pirt ? 'Ada' : 'Belum'}) · Halal (
                      {dossier.has_halal ? 'Ada' : 'Belum'}) · Izin Akses Mitra Bank:{' '}
                      {dossier.bank_consent ? 'Aktif' : 'Privat'}
                    </p>
                    <p className="pt-0.5">
                      Status Verifikasi Dokumen:{' '}
                      <strong className="font-semibold text-[#176B39]">
                        Disetujui Pemilik Usaha
                      </strong>{' '}
                      <span className="dossier-muted tabular-nums">
                        ({formatDateTimeId(dossier.approved_at)})
                      </span>
                    </p>
                    <p>
                      Status Kelayakan Kapasitas:{' '}
                      <strong className="font-semibold text-[#0F172A]">
                        {capacityStatus.label}
                      </strong>{' '}
                      <span className="dossier-muted">({capacityStatus.detail})</span>
                    </p>
                  </div>
                </section>

                {/* Bagian 2: Ringkasan Keuangan */}
                <section className="dossier-print-block mb-4">
                  <h2 className="text-[11pt] font-bold text-[#0F172A]">
                    2. Ringkasan Keuangan ({periodLabel})
                  </h2>
                  <div className="mt-1.5 space-y-1 text-[9.5pt] tabular-nums">
                    <p>
                      Omzet usaha tercatat:{' '}
                      <strong className="font-semibold">{formatIdr(dossier.total_income)}</strong> ·
                      Beban operasional:{' '}
                      <strong className="font-semibold">{formatIdr(dossier.total_expense)}</strong>
                    </p>
                    <p>
                      Pengeluaran pribadi (prive terpisah):{' '}
                      <strong className="font-semibold text-[#B31B18]">
                        {formatIdr(dossier.total_prive)}
                      </strong>{' '}
                      (rasio prive {formatPercent(dossier.prive_ratio_percent)} terhadap omzet)
                    </p>
                    <p>
                      {isSnapshotAligned && evaluation?.net_profit != null ? (
                        <>
                          Laba bersih total:{' '}
                          <strong className="font-semibold">
                            {formatIdr(evaluation.net_profit)}
                          </strong>{' '}
                          ·{' '}
                        </>
                      ) : null}
                      Rata-rata laba bersih / bulan:{' '}
                      <strong className="font-semibold text-[#176B39]">
                        {formatIdr(dossier.monthly_net_profit)}
                      </strong>
                    </p>
                    <p>
                      Skor kelayakan:{' '}
                      <strong className="font-semibold">{dossier.readiness_score} / 100</strong>
                    </p>
                  </div>
                </section>

                {/* Bagian 3: Simulasi Pinjaman KUR & Catatan Risiko */}
                <section className="dossier-print-block mb-4">
                  <h2 className="text-[11pt] font-bold text-[#0F172A]">
                    3. Simulasi Pinjaman KUR & Catatan Risiko
                  </h2>
                  <div className="mt-1.5 space-y-1 text-[9.5pt] tabular-nums">
                    <p>
                      Plafon pengajuan:{' '}
                      <strong className="font-semibold">
                        {formatIdr(dossier.requested_plafon)}
                      </strong>{' '}
                      · Plafon disarankan (batas aman DSR maks. 35,00%):{' '}
                      <strong className="font-semibold">
                        {formatIdr(dossier.recommended_plafon)}
                      </strong>{' '}
                      ({dossier.recommended_tenor} bulan)
                    </p>
                    <p>
                      Tenor: {dossier.requested_tenor} bulan · Bunga {formatPercent(interestRate)}{' '}
                      efektif/tahun
                    </p>
                    <p>
                      Angsuran per bulan:{' '}
                      <strong className="font-semibold">
                        {formatIdr(dossier.monthly_installment)}
                      </strong>{' '}
                      (DSR{' '}
                      <strong
                        className={`font-semibold ${
                          Number(dossier.dsr_percent) <= 35 ? 'text-[#176B39]' : 'text-[#B31B18]'
                        }`}
                      >
                        {formatPercent(dossier.dsr_percent)}
                      </strong>{' '}
                      dari laba bersih bulanan)
                    </p>
                    <p className="dossier-muted pt-0.5 text-[8.8pt] italic tabular-nums">
                      Sinyal kepatuhan pajak tambahan (estimasi PPh Final 0,5% PP 55/2022, bukan
                      kewajiban terpisah): {taxSignalText}
                    </p>
                    <p className="pt-1 text-[9pt] leading-[1.45]">
                      <strong className="font-semibold">Catatan Risiko & Pemisahan Kas:</strong>{' '}
                      {dossier.executive_summary} {capacityStatus.guidance}
                    </p>
                    {evaluation && !isSnapshotAligned && (
                      <p className="text-[8.8pt] font-medium text-[#853A0A]">
                        Catatan Pembaruan Data: Terdapat penambahan atau perubahan transaksi kas
                        setelah tanggal verifikasi dokumen ini.
                      </p>
                    )}
                  </div>
                </section>

                {/* Lampiran Tabel Rincian Transaksi Tercatat (Multi-halaman dengan thead berulang) */}
                {printableTransactions.length > 0 && (
                  <section className="mb-5">
                    <h2 className="text-[11pt] font-bold text-[#0F172A]">
                      Lampiran Rincian Transaksi Tercatat ({printableTransactions.length} Transaksi)
                    </h2>
                    <table className="dossier-tx-table">
                      <thead>
                        <tr>
                          <th style={{ width: '14%' }}>Tanggal</th>
                          <th style={{ width: '34%' }}>Keterangan Transaksi</th>
                          <th style={{ width: '17%' }}>Kategori</th>
                          <th style={{ width: '12%' }}>Jenis</th>
                          <th style={{ width: '13%', textAlign: 'right' }}>Nominal</th>
                          <th style={{ width: '10%' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {printableTransactions.map((tx) => {
                          const meta = TX_TYPE_META[tx.tx_type] || TX_TYPE_META.EXPENSE;
                          const needsReview = Boolean(tx.is_flagged && !tx.reviewed_by_human);
                          return (
                            <tr key={tx.id}>
                              <td className="dossier-num whitespace-nowrap tabular-nums">
                                {formatDateId(tx.tx_date)}
                              </td>
                              <td>{tx.raw_text}</td>
                              <td>{tx.category}</td>
                              <td className="whitespace-nowrap">{meta.label}</td>
                              <td className="dossier-num whitespace-nowrap text-right font-medium tabular-nums">
                                {formatIdr(tx.amount)}
                              </td>
                              <td className="whitespace-nowrap">
                                {needsReview ? 'Perlu Tinjau' : 'Terverifikasi'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </section>
                )}

                {/* Bagian 4: Blok Persetujuan Pemeriksa & Catatan Keterbukaan (Disclaimer) */}
                <footer className="dossier-print-block dossier-border mt-4 border-t pt-3">
                  <h2 className="text-[10.5pt] font-bold text-[#0F172A]">
                    4. Persetujuan Pemeriksa & Catatan Keterbukaan
                  </h2>
                  <div className="print-grid-2 mt-1.5 text-[8.8pt]">
                    <div>
                      <p className="dossier-muted">Pemeriksa / Pemilik Usaha</p>
                      <p className="font-semibold text-[#0F172A]">
                        {dossier.owner_name} (Pemilik {dossier.business_name})
                      </p>
                      <p className="dossier-muted tabular-nums">
                        Waktu Verifikasi: {formatDateTimeId(dossier.approved_at)}
                      </p>
                    </div>
                    <div>
                      <p className="dossier-muted">Catatan Singkat Pemeriksa</p>
                      <p className="text-[#0F172A]">
                        Pemisahan transaksi kas pribadi (prive) dari beban operasional usaha serta
                        parameter pengajuan KUR telah ditinjau dan disetujui pemilik usaha.
                      </p>
                    </div>
                  </div>
                  <p className="dossier-muted mt-2.5 text-[8pt] leading-[1.4]">
                    <strong className="font-semibold text-[#0F172A]">
                      Catatan Keterbukaan & Disclaimer:
                    </strong>{' '}
                    Dokumen ini merupakan hasil simulasi dan evaluasi kesiapan mandiri berdasarkan
                    catatan transaksi pengguna pada aplikasi SiagaKur dengan asumsi suku bunga
                    referensi KUR. Dokumen ini disusun untuk mendukung keterbukaan informasi
                    keuangan UMKM, bukan merupakan penawaran atau keputusan persetujuan kredit resmi
                    dari bank penyalur KUR, serta bukan dokumen pengesahan, rekomendasi, maupun
                    sertifikasi resmi dari Otoritas Jasa Keuangan (OJK). Keputusan penyaluran kredit
                    sepenuhnya menjadi kewenangan masing-masing lembaga jasa keuangan penyalur.
                  </p>
                </footer>
              </article>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
