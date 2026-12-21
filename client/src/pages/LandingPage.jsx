import { useEffect, useState } from 'react';
import { getPublicStats, parseTransaction } from '../api/client.js';
import OrbitalIconCloud from '../components/OrbitalIconCloud.jsx';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import { defaultHomeForRole, useAuth } from '../context/AuthContext.jsx';
import { AppLink } from '../lib/router.js';
import {
  ROLE_META,
  SOURCE_META,
  TX_TYPE_META,
  formatIdr,
} from '../utils/formatters.js';

const LIVE_SAMPLES = [
  'Terima pelunasan katering rapat 140 box 4.2jt',
  'Ambil kas toko 250rb buat pulsa pribadi',
  'Kulakan beras dan minyak goreng kemasan 3.6jt',
];

const THREE_PILLARS = [
  {
    num: '01',
    tag: 'Catatan Harian',
    title: 'Tulis seperti catatan warung',
    body: 'Ketik pemasukan, belanja bahan, atau pengambilan pribadi dalam satu kalimat. Sistem langsung mengelompokkannya tanpa rumus rumit.',
  },
  {
    num: '02',
    tag: 'Kalkulasi Pasti',
    title: 'Angsuran & DSR terukur akurat',
    body: 'Simulasi plafon, tenor, rasio cicilan terhadap laba, dan estimasi PPh Final 0,5% dihitung secara deterministik agar bebas selisih angka.',
  },
  {
    num: '03',
    tag: 'Kendali Pemilik',
    title: 'Dossier terbuka atas izin Anda',
    body: 'Tidak ada penerbitan otomatis. Anda memeriksa transaksi pribadi, menyetujui ringkasan, dan menentukan kapan berkas dibagikan ke bank.',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Catat Kas dengan Bahasa Sehari-hari',
    summary: 'Tulis transaksi seperti di buku warung atau chat pelanggan.',
    detail:
      'Ketik catatan sederhana seperti "Jual katering 1.2jt" atau "Tarik kas 200rb buat pulsa pribadi". Sistem langsung membaca nominal, kategori, serta memisahkan keperluan pribadi dari kas usaha.',
    points: [
      'Mengenali format nominal populer (rb, ribu, jt, juta)',
      'Otomatis menandai pengeluaran pribadi agar laba usaha tetap akurat',
      'Tetap bekerja cepat walaupun tanpa koneksi layanan AI eksternal',
    ],
    ctaLabel: 'Coba Pembukuan',
    ctaTo: '/workspace',
  },
  {
    num: '02',
    title: 'Hitung Skor Kelayakan & Simulasi KUR',
    summary: 'Ketahui skor kelayakan, rasio cicilan, dan estimasi pajak usaha.',
    detail:
      'Setiap transaksi otomatis menghitung laba bersih bulanan, angsuran KUR, rasio cicilan terhadap laba, rekomendasi plafon aman, hingga estimasi ambang bebas pajak UMKM.',
    points: [
      'Rekomendasi plafon dan tenor aman agar cicilan tidak membebani kas',
      'Menampilkan langkah perbaikan paling berdampak untuk menaikkan skor',
      'Dilengkapi laporan laba rugi dan estimasi PPh Final UMKM 0,5%',
    ],
    ctaLabel: 'Buka Simulasi KUR',
    ctaTo: '/workspace',
  },
  {
    num: '03',
    title: 'Verifikasi & Persetujuan Pemilik Usaha',
    summary: 'Anda memegang kendali penuh sebelum berkas bank dibuka.',
    detail:
      'Sistem menandai transaksi yang masih meragukan agar Anda bisa mengecek atau mengubah kategorinya terlebih dahulu. Dossier KUR baru terbit setelah Anda menyetujuinya secara eksplisit.',
    points: [
      'Tidak ada penerbitan berkas otomatis tanpa persetujuan pemilik',
      'Riwayat setiap pemeriksaan tersimpan rapi di detail audit',
      'Dossier KUR Siap-Bank langsung bisa dicetak atau disimpan sebagai PDF',
    ],
    ctaLabel: 'Lihat Panel Persetujuan',
    ctaTo: '/workspace',
  },
  {
    num: '04',
    title: 'Bagikan ke Bank Atas Izin Anda',
    summary: 'Mitra bank dan pembina hanya melihat data sesuai izin privasi.',
    detail:
      'Nyalakan izin akses bank hanya saat Anda siap mengajukan KUR. Analis bank dapat meninjau ringkasan Dossier KUR tanpa pernah melihat riwayat catatan transaksi harian Anda.',
    points: [
      'Catatan transaksi harian mentah tetap privat milik pemilik usaha',
      'Status persetujuan dari analis bank tampil langsung di profil Anda',
      'Pembina daerah melihat ringkasan wilayah untuk memprioritaskan bantuan',
    ],
    ctaLabel: 'Pilih Akun Uji Coba',
    ctaTo: '/masuk',
  },
];

const SEGMENT_CONTENT = {
  UMKM: {
    badge: 'Untuk Pemilik UMKM',
    title: 'Pisahkan kas usaha dan pribadi, lalu siapkan berkas KUR dalam hitungan menit',
    description:
      'Tidak perlu rumus akuntansi rumit. Catat transaksi harian, konfirmasi item pribadi yang ditandai, dan cetak Dossier KUR siap diajukan ke bank.',
    highlights: [
      'Pembukuan cepat dari kalimat sehari-hari',
      'Persetujuan pemilik (HITL) sebelum berkas terbuka',
      'Estimasi PPh Final UMKM 0,5% & Asisten Siaga',
    ],
    ctaLabel: 'Mulai Gratis untuk UMKM',
    ctaTo: '/masuk',
  },
  MITRA: {
    badge: 'Untuk Pembina & Mitra Bank',
    title: 'Pantau kesiapan KUR wilayah dan tinjau berkas UMKM secara terstruktur',
    description:
      'Dinas pembina melihat ringkasan agregat kecamatan untuk menentukan prioritas pendampingan, sementara analis bank hanya meninjau Dossier dari UMKM yang memberi izin akses.',
    highlights: [
      'Ringkasan skor & rasio cicilan berbasis catatan terverifikasi',
      'Privasi terjaga: transaksi harian mentah tidak pernah dibagikan',
      'Riwayat keputusan verifikasi langsung tersinkron ke profil UMKM',
    ],
    ctaLabel: 'Masuk Portal Mitra',
    ctaTo: '/masuk',
  },
};

function SiagaMascotBadge({ size = 'sm' }) {
  const dim = size === 'lg' ? 'h-16 w-16 rounded-[18px]' : 'h-6 w-6 rounded-full';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#60A5FA] via-[#2563EB] to-[#1D4ED8] text-[#FFFFFF] shadow-sm ${dim}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={size === 'lg' ? 'h-8 w-8' : 'h-3.5 w-3.5'}
      >
        <path d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
        <path d="M9.5 12.2l1.8 1.8 3.5-3.8" />
      </svg>
    </span>
  );
}

function DiagonalArrowIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
    </svg>
  );
}

export default function LandingPage() {
  const { user } = useAuth();

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [sampleText, setSampleText] = useState(LIVE_SAMPLES[0]);
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [parseErr, setParseErr] = useState('');

  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeSegment, setActiveSegment] = useState('UMKM');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [statsData, initialParsed] = await Promise.all([
          getPublicStats(),
          parseTransaction(LIVE_SAMPLES[0]).catch(() => null),
        ]);
        if (!active) return;
        setStats(statsData);
        if (initialParsed?.parsed) {
          setParseResult(initialParsed.parsed);
        }
      } catch (err) {
        if (active) {
          setStatsError(err.message || 'Gagal memuat statistik ekosistem.');
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleTestParse(event, customText = null) {
    event?.preventDefault();
    const targetText = (customText ?? sampleText).trim();
    if (!targetText) {
      setParseErr('Masukkan contoh kalimat transaksi terlebih dahulu.');
      return;
    }
    setParsing(true);
    setParseErr('');
    try {
      const res = await parseTransaction(targetText);
      setParseResult(res.parsed);
    } catch (err) {
      setParseErr(err.message || 'Gagal menganalisis teks transaksi.');
    } finally {
      setParsing(false);
    }
  }

  const activeStep = WORKFLOW_STEPS[activeStepIdx] || WORKFLOW_STEPS[0];
  const timelineScale = (activeStepIdx + 1) / WORKFLOW_STEPS.length;
  const txMeta = parseResult ? TX_TYPE_META[parseResult.tx_type] || TX_TYPE_META.EXPENSE : null;
  const srcMeta = parseResult
    ? SOURCE_META[parseResult.source] || SOURCE_META.RULE_FALLBACK
    : null;
  const segmentData = SEGMENT_CONTENT[activeSegment];

  return (
    <main id="main-workspace" className="bg-[#FFFFFF] text-[#0F172A]">
      {/* Band 1: White Canvas + Oversized Sunlight Hero Container */}
      <div className="mx-auto max-w-[1312px] px-4 pb-12 pt-6 sm:px-6 md:px-8 md:pt-8">
        <section className="nera-hero-surface p-6 sm:p-10 lg:p-14">
          <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="min-w-0 lg:col-span-7">
              <div className="nera-eyebrow-badge inline-flex min-h-[34px] items-center gap-2 py-1 pl-1.5 pr-4 text-[13px] font-medium text-[#FFFFFF]">
                <SiagaMascotBadge size="sm" />
                <span>Pendamping Pembukuan &amp; Kesiapan KUR UMKM</span>
              </div>

              <h1 className="mt-6 text-[40px] font-bold leading-[0.96] tracking-[-0.035em] text-[#FFFFFF] sm:text-[58px] lg:text-[72px]">
                <span className="block overflow-hidden pb-1">
                  <span className="clearday-hero-rise" style={{ animationDelay: '60ms' }}>
                    Kas UMKM Rapi,
                  </span>
                </span>
                <span className="block overflow-hidden pb-1.5">
                  <span className="clearday-hero-rise text-[#EFF6FF]" style={{ animationDelay: '150ms' }}>
                    KUR Lebih Siap.
                  </span>
                </span>
              </h1>

              <p
                className="clearday-hero-fade mt-5 max-w-xl text-[16px] leading-[1.6] text-[#F8FAFC] sm:text-[18px]"
                style={{ animationDelay: '240ms' }}
              >
                Catat kas harian usaha dengan bahasa sehari-hari, pantau rasio cicilan aman, dan
                terbitkan Dossier KUR resmi atas persetujuan Anda.
              </p>

              <div
                className="clearday-hero-fade mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
                style={{ animationDelay: '320ms' }}
              >
                {user ? (
                  <>
                    <AppLink
                      to={defaultHomeForRole(user.role)}
                      className="nera-btn-hero-white min-h-[48px] py-1.5 pl-6 pr-2 text-[15px]"
                    >
                      <span>Buka Portal {ROLE_META[user.role]?.shortLabel || 'Saya'}</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F1FF] text-[#2563EB]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                    <AppLink
                      to="/masuk"
                      className="nera-btn-outline-hero min-h-[48px] px-6 text-[15px]"
                    >
                      Ganti Akun
                    </AppLink>
                  </>
                ) : (
                  <>
                    <AppLink
                      to="/masuk"
                      className="nera-btn-hero-white min-h-[48px] py-1.5 pl-6 pr-2 text-[15px]"
                    >
                      <span>Masuk &amp; Coba UMKM</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F1FF] text-[#2563EB]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                    <AppLink
                      to="/daftar"
                      className="nera-btn-outline-hero min-h-[48px] px-6 text-[15px]"
                    >
                      Daftar Usaha Baru
                    </AppLink>
                  </>
                )}
              </div>

              {/* Measured Live Counters */}
              <div className="mt-9 border-t border-[#FFFFFF]/30 pt-5">
                {statsLoading ? (
                  <p className="text-[13px] text-[#E8F1FF]">Memuat ringkasan data...</p>
                ) : statsError ? (
                  <p className="text-[13px] text-[#E8F1FF]">{statsError}</p>
                ) : stats ? (
                  <dl className="grid grid-cols-3 gap-4 sm:max-w-lg">
                    <div>
                      <dt className="text-[12px] font-medium text-[#E8F1FF]">UMKM Terdaftar</dt>
                      <dd className="mt-1 text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[34px]">
                        {stats.total_umkm}
                      </dd>
                    </div>
                    <div className="border-l border-[#FFFFFF]/30 pl-4">
                      <dt className="text-[12px] font-medium text-[#E8F1FF]">Dossier Disetujui</dt>
                      <dd className="mt-1 text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[34px]">
                        {stats.approved_dossier_count}
                      </dd>
                    </div>
                    <div className="border-l border-[#FFFFFF]/30 pl-4">
                      <dt className="text-[12px] font-medium text-[#E8F1FF]">Rata-rata Skor</dt>
                      <dd className="mt-1 text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[34px]">
                        {stats.avg_score}
                        <span className="text-[15px] font-medium text-[#E8F1FF]">/100</span>
                      </dd>
                    </div>
                  </dl>
                ) : null}
              </div>
            </div>

            {/* Live Interactive Parser Preview Card (Elevated White Surface) */}
            <div className="min-w-0 lg:col-span-5">
              <div className="rounded-[20px] border border-[#0F172A]/12 bg-[#FFFFFF] p-5 text-[#0F172A] shadow-[0_24px_80px_0_rgba(15,23,42,0.22)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#0F172A]">
                    Coba Catat Transaksi Cepat
                  </h2>
                  {srcMeta && (
                    <span className={`inline-flex h-7 items-center rounded-full px-3 text-[12px] font-semibold ${srcMeta.badgeClass}`}>
                      {srcMeta.label}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[14px] text-[#475569]">
                  Ketik catatan kas harian untuk melihat pemisahan kas usaha dan pengeluaran pribadi.
                </p>

                <form onSubmit={handleTestParse} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="landing-sample-input" className="text-[12px] font-semibold text-[#0F172A]">
                      Kalimat Transaksi
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        id="landing-sample-input"
                        type="text"
                        value={sampleText}
                        onChange={(e) => setSampleText(e.target.value)}
                        placeholder="Contoh: Jual katering 1.2jt"
                        className="h-11 w-full min-w-0 flex-1 rounded-[8px] border border-[#DCE4F0] bg-[#F4F7FC] px-3.5 text-[16px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-[#FFFFFF]"
                      />
                      <button
                        type="submit"
                        disabled={parsing}
                        className="clearday-btn-primary inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-[14px] font-semibold"
                      >
                        {parsing ? 'Membaca...' : 'Analisis'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {LIVE_SAMPLES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        disabled={parsing}
                        onClick={() => {
                          setSampleText(item);
                          handleTestParse(null, item);
                        }}
                        className="inline-flex min-h-[38px] items-center rounded-full bg-[#F4F7FC] px-3 py-1.5 text-left text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#E8F1FF] hover:text-[#1249B8] disabled:opacity-60"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </form>

                {parseErr && (
                  <p role="alert" className="mt-3 rounded-[8px] bg-[#FDE7E5] px-3.5 py-2.5 text-[13px] font-medium text-[#C5221F]">
                    {parseErr}
                  </p>
                )}

                {parseResult && (
                  <div className="mt-4 rounded-[14px] border border-[#DCE4F0] bg-[#F4F7FC] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {txMeta && (
                        <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${txMeta.badgeClass}`}>
                          {txMeta.label}
                        </span>
                      )}
                      <span className="text-[20px] font-bold tracking-[-0.02em] tabular-nums text-[#0F172A]">
                        {formatIdr(parseResult.amount)}
                      </span>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                      <div>
                        <dt className="text-[#475569]">Kategori</dt>
                        <dd className="font-semibold text-[#0F172A]">{parseResult.category}</dd>
                      </div>
                      <div>
                        <dt className="text-[#475569]">Status Pemeriksaan</dt>
                        <dd className={`font-semibold ${parseResult.is_flagged ? 'text-[#C5221F]' : 'text-[#176B39]'}`}>
                          {parseResult.is_flagged ? 'Perlu Konfirmasi Anda' : 'Kas Usaha Bersih'}
                        </dd>
                      </div>
                    </dl>
                    {parseResult.flag_reason && (
                      <p className="mt-2.5 rounded-[8px] border border-[#DCE4F0] bg-[#FFFFFF] px-3 py-2 text-[12px] text-[#475569]">
                        Catatan: {parseResult.flag_reason}
                      </p>
                    )}
                    <details className="mt-2.5 text-[12px] text-[#475569]">
                      <summary className="inline-flex items-center font-medium text-[#475569] hover:text-[#0F172A]">
                        Detail Teknis
                      </summary>
                      <p className="mt-1 rounded-[8px] border border-[#DCE4F0] bg-[#FFFFFF] px-3 py-1.5 tabular-nums text-[#475569]">
                        Sumber: {parseResult.source} | Latensi: {parseResult.latency_ms ?? 0} ms
                      </p>
                    </details>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Band 2: White Canvas - Measured 3-Column Feature Pillars Grid */}
      <section className="bg-[#FFFFFF] py-12">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {THREE_PILLARS.map((pillar, idx) => (
              <ScrollFadeUp key={pillar.num} delay={idx * 0.05} className="h-full">
                <article className="nera-card flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-7 items-center rounded-full bg-[#E8F1FF] px-3 text-[12px] font-bold text-[#1249B8]">
                        {pillar.tag}
                      </span>
                      <span className="text-[13px] font-extrabold tabular-nums text-[#64748B]">
                        {pillar.num}
                      </span>
                    </div>
                    <h2 className="mt-4 text-[22px] font-bold leading-[1.18] tracking-[-0.025em] text-[#0F172A]">
                      {pillar.title}
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-[1.6] text-[#475569]">
                      {pillar.body}
                    </p>
                  </div>
                </article>
              </ScrollFadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3: Full-Bleed Surface Alt (#EBF2FE) - 2x2 Interactive Showcase Grid */}
      <section id="fitur" className="bg-[#EBF2FE] py-16">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 md:px-8">
          <ScrollFadeUp className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex h-8 items-center rounded-full bg-[#E8F1FF] px-3.5 text-[12px] font-bold text-[#1249B8]">
                Keuangan Harian dalam Satu Tempat
              </span>
              <h2 className="mt-3 text-[34px] font-bold leading-[1.06] tracking-[-0.03em] text-[#0F172A] sm:text-[46px]">
                Semua yang Dibutuhkan UMKM untuk Siap KUR
              </h2>
              <p className="mt-2.5 text-[16px] leading-[1.6] text-[#475569]">
                Merapikan buku kas harian, memisahkan pengeluaran pribadi, hingga mencetak berkas pengajuan KUR dalam satu alur yang jelas.
              </p>
            </div>
            <AppLink
              to="/masuk"
              className="warm-cta-pill min-h-[46px] shrink-0 py-1.5 pl-6 pr-2 text-[14px]"
            >
              <span>Buka Workspace</span>
              <span aria-hidden="true" className="warm-cta-pill-icon">
                <DiagonalArrowIcon className="h-3.5 w-3.5" />
              </span>
            </AppLink>
          </ScrollFadeUp>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Card 1: White Card LG + Tilted Mobile Mockup Clipping */}
            <ScrollFadeUp delay={0.04} className="h-full">
              <article className="nera-card-lg warm-interactive-card flex h-full flex-col justify-between overflow-hidden p-6 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[22px] font-bold leading-[1.18] tracking-[-0.025em] text-[#0F172A]">
                      Pembukuan Kas Harian Cepat
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-[#475569]">
                      Catat pemasukan, beban usaha, dan pengeluaran pribadi dari satu baris kalimat tanpa rumus akuntansi.
                    </p>
                  </div>
                  <AppLink
                    to="/masuk"
                    aria-label="Buka pembukuan kas harian cepat"
                    className="warm-arrow-box shrink-0"
                  >
                    <DiagonalArrowIcon className="h-4 w-4" />
                  </AppLink>
                </div>

                <div className="relative mt-6 h-[215px] overflow-hidden rounded-[14px] border border-[#DCE4F0] bg-[#F4F7FC]">
                  <div
                    aria-hidden="true"
                    className="mx-auto mt-4 w-[86%] max-w-[310px] -rotate-6 rounded-[18px] border border-[#DCE4F0] bg-[#FFFFFF] p-4 shadow-[0_12px_26px_0_rgba(15,23,42,0.12)]"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569]">
                      <span>Kas Usaha Bulan Ini</span>
                      <span className="rounded-full bg-[#DFF5E4] px-2 py-0.5 text-[#176B39]">Aktif</span>
                    </div>
                    <p className="mt-1 text-[22px] font-bold tracking-[-0.02em] tabular-nums text-[#0F172A]">
                      Rp 34.500.000
                    </p>
                    <div className="mt-3 space-y-2 text-[11px]">
                      <div className="flex items-center justify-between rounded-[8px] bg-[#F4F7FC] px-2.5 py-1.5">
                        <span className="font-medium text-[#0F172A]">Katering 140 box</span>
                        <span className="font-bold tabular-nums text-[#176B39]">+Rp 4.200.000</span>
                      </div>
                      <div className="flex items-center justify-between rounded-[8px] bg-[#FDE7E5]/80 px-2.5 py-1.5">
                        <span className="font-medium text-[#C5221F]">Pulsa pribadi (Prive)</span>
                        <span className="font-bold tabular-nums text-[#C5221F]">-Rp 250.000</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </ScrollFadeUp>

            {/* Card 2: White Card LG + 3D Rotating Orbital Icon Cloud */}
            <ScrollFadeUp delay={0.08} className="h-full">
              <article className="nera-card-lg warm-interactive-card flex h-full flex-col justify-between p-6 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[22px] font-bold leading-[1.18] tracking-[-0.025em] text-[#0F172A]">
                      Terhubung ke Ekosistem Bank &amp; Pembayaran
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-[#475569]">
                      Rangkum mutasi harian dari nota usaha hingga pembayaran digital menjadi berkas siap tinjau mitra penyalur KUR.
                    </p>
                  </div>
                  <AppLink
                    to="/masuk"
                    aria-label="Lihat integrasi ekosistem bank dan pembayaran"
                    className="warm-arrow-box shrink-0"
                  >
                    <DiagonalArrowIcon className="h-4 w-4" />
                  </AppLink>
                </div>

                <div className="mt-6">
                  <OrbitalIconCloud />
                </div>
              </article>
            </ScrollFadeUp>

            {/* Card 3: Measured Dark Espresso Gradient Simulation Card */}
            <ScrollFadeUp delay={0.12} className="h-full">
              <article className="warm-contour-card warm-interactive-card flex h-full flex-col justify-between rounded-[20px] border border-[#334155] p-6 sm:p-7">
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex h-7 items-center rounded-full border border-[#DBEAFE]/25 bg-[#FFFFFF]/10 px-3 text-[11px] font-bold text-[#93C5FD]">
                      Simulasi Kapasitas KUR
                    </span>
                    <h3 className="mt-3 text-[22px] font-bold leading-[1.18] tracking-[-0.025em] text-[#FFFFFF]">
                      Estimasi Angsuran &amp; Skor Kelayakan
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-[#DBEAFE]">
                      Uji skenario plafon, tenor, dan rasio cicilan aman (DSR) sebelum mengajukan kredit ke bank.
                    </p>
                  </div>
                  <AppLink
                    to="/masuk"
                    aria-label="Buka simulasi kapasitas KUR"
                    className="warm-arrow-box shrink-0"
                  >
                    <DiagonalArrowIcon className="h-4 w-4" />
                  </AppLink>
                </div>

                <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 rounded-[14px] border border-[#DBEAFE]/18 bg-[#FFFFFF]/8 p-4 backdrop-blur-xs">
                  <div>
                    <p className="text-[12px] font-medium text-[#DBEAFE]">Contoh Skor Kesiapan</p>
                    <p className="mt-1 text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#FFFFFF]">
                      78<span className="text-[15px] font-medium text-[#BFDBFE]">/100</span>
                    </p>
                    <p className="mt-1.5 text-[12px] font-medium text-[#93C5FD]">Layak diajukan</p>
                  </div>
                  <div className="border-l border-[#DBEAFE]/18 pl-4">
                    <p className="text-[12px] font-medium text-[#DBEAFE]">Rasio Cicilan (DSR)</p>
                    <p className="mt-1 text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#60A5FA]">
                      25,8%
                    </p>
                    <p className="mt-1.5 text-[12px] text-[#DBEAFE]">Di bawah batas aman 35%</p>
                  </div>
                </div>
              </article>
            </ScrollFadeUp>

            {/* Card 4: White Card LG + Interactive Folder Fan-Out Lift */}
            <ScrollFadeUp delay={0.16} className="h-full">
              <article className="nera-card-lg warm-interactive-card flex h-full flex-col justify-between p-6 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[22px] font-bold leading-[1.18] tracking-[-0.025em] text-[#0F172A]">
                      Persetujuan Pemilik &amp; Paket Dossier PDF
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-[#475569]">
                      Tinjau item pengeluaran pribadi, setujui proposal secara eksplisit, lalu cetak berkas pengajuan KUR rapi dalam 1 klik.
                    </p>
                  </div>
                  <AppLink
                    to="/masuk"
                    aria-label="Lihat persetujuan pemilik dan dossier PDF"
                    className="warm-arrow-box shrink-0"
                  >
                    <DiagonalArrowIcon className="h-4 w-4" />
                  </AppLink>
                </div>

                <div
                  aria-hidden="true"
                  className="relative mt-6 flex h-[175px] items-end justify-center overflow-hidden rounded-[14px] border border-[#DCE4F0] bg-[#F4F7FC] px-4 pt-6"
                >
                  <div className="warm-folder-layer warm-folder-layer-3 absolute bottom-8 w-[76%] rounded-t-[12px] border border-[#BFDBFE] bg-[#EBF2FE] px-4 py-3 shadow-xs">
                    <span className="text-[11px] font-bold text-[#334155]">03. Laporan Laba Rugi &amp; Pajak</span>
                  </div>
                  <div className="warm-folder-layer warm-folder-layer-2 absolute bottom-4 w-[82%] rounded-t-[12px] border border-[#2563EB]/30 bg-[#E8F1FF] px-4 py-3 shadow-xs">
                    <span className="text-[11px] font-bold text-[#1249B8]">02. Verifikasi Pengeluaran Pribadi</span>
                  </div>
                  <div className="warm-folder-layer warm-folder-layer-1 relative z-10 w-[88%] rounded-t-[14px] border border-[#0F172A]/15 bg-[#0F172A] px-4 py-3.5 text-[#F8FAFC] shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold">01. Paket Dossier KUR Siap-Bank</span>
                      <span className="rounded-full bg-[#176B39] px-2.5 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                        Siap Cetak PDF
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </ScrollFadeUp>
          </div>
        </div>
      </section>

      {/* Band 4: White Canvas - Segmented Pill Toggle Showcase */}
      <section className="bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 md:px-8">
          <ScrollFadeUp>
            <div className="nera-card-lg p-6 sm:p-10">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div
                  role="tablist"
                  aria-label="Pilih segmen pengguna SiagaKur"
                  className="inline-flex rounded-full bg-[#F4F7FC] p-1 ring-1 ring-[#DCE4F0]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSegment === 'UMKM'}
                    onClick={() => setActiveSegment('UMKM')}
                    className={`min-h-[44px] rounded-full px-5 text-[14px] font-bold transition-all duration-200 ${
                      activeSegment === 'UMKM'
                        ? 'bg-[#0F172A] text-[#FFFFFF] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    Pemilik UMKM
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSegment === 'MITRA'}
                    onClick={() => setActiveSegment('MITRA')}
                    className={`min-h-[44px] rounded-full px-5 text-[14px] font-bold transition-all duration-200 ${
                      activeSegment === 'MITRA'
                        ? 'bg-[#0F172A] text-[#FFFFFF] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    Pembina &amp; Mitra Bank
                  </button>
                </div>

                <span className="inline-flex h-8 items-center rounded-full bg-[#E8F1FF] px-3.5 text-[12px] font-bold text-[#1249B8]">
                  {segmentData.badge}
                </span>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8">
                  <h3 className="text-[28px] font-bold leading-[1.12] tracking-[-0.03em] text-[#0F172A] sm:text-[34px]">
                    {segmentData.title}
                  </h3>
                  <p className="mt-3 text-[16px] leading-[1.6] text-[#475569]">
                    {segmentData.description}
                  </p>
                  <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {segmentData.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-[12px] border border-[#DCE4F0] bg-[#F4F7FC] px-4 py-3.5 text-[13px] font-medium text-[#0F172A]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#DFF5E4] text-[#176B39]"
                        >
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-2.5 w-2.5">
                            <path d="M3.5 8.5l3 3 6-6.5" />
                          </svg>
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col items-start justify-between gap-5 rounded-[16px] border border-[#DCE4F0] bg-[#F4F7FC] p-6 lg:col-span-4">
                  <div className="flex items-center gap-3.5">
                    <SiagaMascotBadge size="lg" />
                    <div>
                      <p className="text-[15px] font-bold text-[#0F172A]">Asisten Siaga Aktif</p>
                      <p className="text-[13px] text-[#475569]">
                        Panduan langkah demi langkah langsung di dalam workspace.
                      </p>
                    </div>
                  </div>
                  <AppLink
                    to={segmentData.ctaTo}
                    className="warm-cta-pill min-h-[46px] w-full justify-between py-1.5 pl-5 pr-2 text-[14px]"
                  >
                    <span>{segmentData.ctaLabel}</span>
                    <span aria-hidden="true" className="warm-cta-pill-icon">
                      <DiagonalArrowIcon className="h-3.5 w-3.5" />
                    </span>
                  </AppLink>
                </div>
              </div>
            </div>
          </ScrollFadeUp>
        </div>
      </section>

      {/* Band 5: Full-Bleed Surface (#F4F7FC) - Interactive 4-Step How SiagaKur Works */}
      <section id="cara-kerja" className="border-t border-[#DCE4F0] bg-[#F4F7FC] py-16">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 md:px-8">
          <ScrollFadeUp className="max-w-2xl">
            <span className="inline-flex h-8 items-center rounded-full bg-[#E8F1FF] px-3.5 text-[12px] font-bold text-[#1249B8]">
              Alur Kerja Terverifikasi
            </span>
            <h2 className="mt-3 text-[34px] font-bold leading-[1.06] tracking-[-0.03em] text-[#0F172A] sm:text-[46px]">
              Cara Kerja SiagaKur dalam 4 Tahap
            </h2>
            <p className="mt-2.5 text-[16px] leading-[1.6] text-[#475569]">
              Klik setiap tahapan untuk melihat bagaimana catatan kas harian berubah menjadi berkas siap-bank.
            </p>
          </ScrollFadeUp>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <ScrollFadeUp delay={0.06} className="lg:col-span-5">
              <div className="relative pl-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-[5px] top-4 w-[2px] rounded-full bg-[#DCE4F0]"
                >
                  <div
                    className="h-full w-full origin-top rounded-full bg-[#2563EB] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `scaleY(${timelineScale})` }}
                  />
                </div>

                <div role="tablist" aria-label="Tahapan cara kerja SiagaKur" className="flex flex-col gap-3">
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const selected = idx === activeStepIdx;
                    const reached = idx <= activeStepIdx;
                    return (
                      <div key={step.num} className="relative">
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -left-7 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 transition-colors duration-300 ${
                            reached
                              ? 'border-[#2563EB] bg-[#2563EB]'
                              : 'border-[#BFDBFE] bg-[#F4F7FC]'
                          }`}
                        />
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveStepIdx(idx)}
                          className={`flex min-h-[76px] w-full items-start gap-3.5 rounded-[14px] border p-4 text-left transition-all ${
                            selected
                              ? 'border-[#2563EB]/45 bg-[#E8F1FF] shadow-[0_12px_28px_-12px_rgba(15,23,42,0.08)]'
                              : 'border-[#DCE4F0] bg-[#FFFFFF] hover:border-[#2563EB]/30'
                          }`}
                        >
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[13px] font-bold tabular-nums ${
                              selected
                                ? 'bg-[#0F172A] text-[#FFFFFF]'
                                : 'bg-[#F4F7FC] text-[#0F172A]'
                            }`}
                          >
                            {step.num}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[15px] font-bold text-[#0F172A]">
                              {step.title}
                            </span>
                            <span className="mt-0.5 block text-[13px] text-[#475569]">
                              {step.summary}
                            </span>
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollFadeUp>

            <ScrollFadeUp delay={0.12} className="lg:col-span-7">
              <div role="tabpanel" className="nera-card-lg p-6 sm:p-9">
                <span className="inline-flex h-8 items-center rounded-full bg-[#E8F1FF] px-3.5 text-[12px] font-bold text-[#1249B8]">
                  Tahap {activeStep.num}
                </span>
                <h3 className="mt-3.5 text-[24px] font-bold leading-[1.18] tracking-[-0.025em] text-[#0F172A] sm:text-[30px]">
                  {activeStep.title}
                </h3>
                <p className="mt-3 text-[16px] leading-[1.65] text-[#475569]">
                  {activeStep.detail}
                </p>

                <ul className="mt-6 space-y-2.5">
                  {activeStep.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 rounded-[12px] border border-[#DCE4F0] bg-[#F4F7FC] px-4 py-3.5 text-[14px] font-medium text-[#0F172A]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#DFF5E4] text-[#176B39]"
                      >
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                          <path d="M3.5 8.5l3 3 6-6.5" />
                        </svg>
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  <AppLink
                    to={user ? activeStep.ctaTo : '/masuk'}
                    className="warm-cta-pill min-h-[46px] py-1.5 pl-6 pr-2 text-[14px]"
                  >
                    <span>{user ? activeStep.ctaLabel : 'Masuk untuk Mencoba Tahap Ini'}</span>
                    <span aria-hidden="true" className="warm-cta-pill-icon">
                      <DiagonalArrowIcon className="h-3.5 w-3.5" />
                    </span>
                  </AppLink>
                </div>
              </div>
            </ScrollFadeUp>
          </div>
        </div>
      </section>
    </main>
  );
}
