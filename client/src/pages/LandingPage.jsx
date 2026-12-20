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
  const dim = size === 'lg' ? 'h-16 w-16 rounded-[20px]' : 'h-6 w-6 rounded-full';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#FFD6A5] via-[#F48C06] to-[#D94E04] text-[#231812] shadow-sm ${dim}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={size === 'lg' ? 'h-8 w-8 text-[#FFFFFF]' : 'h-3.5 w-3.5 text-[#FFFFFF]'}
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
    <main id="main-workspace" className="mx-auto max-w-[1200px] px-4 pb-20 pt-22 sm:px-6 md:px-8 md:pt-24">
      {/* L1: Rounded Warm Orange Mesh Gradient Hero Container */}
      <section className="warm-hero-surface p-6 sm:p-8 lg:p-11">
        <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="min-w-0 lg:col-span-7">
            <div className="warm-eyebrow-pill inline-flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5 text-[12px] font-semibold text-[#FFFFFF]">
              <SiagaMascotBadge size="sm" />
              <span>Pendamping Pembukuan &amp; Kesiapan KUR UMKM</span>
            </div>

            <h1 className="mt-5 text-[32px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#FFFFFF] sm:text-[42px] lg:text-[48px]">
              <span className="block overflow-hidden">
                <span className="clearday-hero-rise" style={{ animationDelay: '60ms' }}>
                  Pembukuan Harian UMKM
                </span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="clearday-hero-rise text-[#FFF1E6]" style={{ animationDelay: '150ms' }}>
                  Jadi Dossier KUR Siap-Bank
                </span>
              </span>
            </h1>

            <p
              className="clearday-hero-fade mt-4 max-w-xl text-[15px] leading-[1.65] text-[#FFF7ED] sm:text-[17px]"
              style={{ animationDelay: '240ms' }}
            >
              Catat kas usaha harian dengan bahasa sehari-hari, ukur skor kesiapan KUR, dan bagikan
              berkas resmi ke bank atas persetujuan Anda.
            </p>

            <div
              className="clearday-hero-fade mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
              style={{ animationDelay: '320ms' }}
            >
              {user ? (
                <>
                  <AppLink
                    to={defaultHomeForRole(user.role)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#231812] py-1.5 pl-6 pr-2 text-[15px] font-semibold text-[#FFFFFF] shadow-[0_14px_28px_-10px_rgba(35,24,18,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#18181B]"
                  >
                    <span>Buka Portal {ROLE_META[user.role]?.shortLabel || 'Saya'}</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF] text-[#D94E04]">
                      <DiagonalArrowIcon className="h-3.5 w-3.5" />
                    </span>
                  </AppLink>
                  <AppLink
                    to="/masuk"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#FFFFFF]/35 bg-[#FFFFFF]/12 px-6 text-[15px] font-medium text-[#FFFFFF] backdrop-blur-sm transition-colors hover:bg-[#FFFFFF]/22"
                  >
                    Ganti Akun
                  </AppLink>
                </>
              ) : (
                <>
                  <AppLink
                    to="/masuk"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#231812] py-1.5 pl-6 pr-2 text-[15px] font-semibold text-[#FFFFFF] shadow-[0_14px_28px_-10px_rgba(35,24,18,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#18181B]"
                  >
                    <span>Masuk &amp; Coba UMKM</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF] text-[#D94E04]">
                      <DiagonalArrowIcon className="h-3.5 w-3.5" />
                    </span>
                  </AppLink>
                  <AppLink
                    to="/daftar"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#FFFFFF]/35 bg-[#FFFFFF]/12 px-6 text-[15px] font-medium text-[#FFFFFF] backdrop-blur-sm transition-colors hover:bg-[#FFFFFF]/22"
                  >
                    Daftar Usaha Baru
                  </AppLink>
                </>
              )}
            </div>

            {/* Live Counters on Warm Glass Strip */}
            <div className="mt-8 border-t border-[#FFFFFF]/22 pt-5">
              {statsLoading ? (
                <p className="text-[13px] text-[#FFF1E6]">Memuat ringkasan data...</p>
              ) : statsError ? (
                <p className="text-[13px] text-[#FFF1E6]">{statsError}</p>
              ) : stats ? (
                <dl className="grid grid-cols-3 gap-4 sm:max-w-lg">
                  <div>
                    <dt className="text-[12px] font-medium text-[#FFEDD5]">UMKM Terdaftar</dt>
                    <dd className="mt-1 text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[28px]">
                      {stats.total_umkm}
                    </dd>
                  </div>
                  <div className="border-l border-[#FFFFFF]/22 pl-4">
                    <dt className="text-[12px] font-medium text-[#FFEDD5]">Dossier Disetujui</dt>
                    <dd className="mt-1 text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[28px]">
                      {stats.approved_dossier_count}
                    </dd>
                  </div>
                  <div className="border-l border-[#FFFFFF]/22 pl-4">
                    <dt className="text-[12px] font-medium text-[#FFEDD5]">Rata-rata Skor</dt>
                    <dd className="mt-1 text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[28px]">
                      {stats.avg_score}
                      <span className="text-[14px] font-normal text-[#FFEDD5]">/100</span>
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </div>

          {/* Live Interactive Parser Preview Card inside Hero */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-[22px] border border-[#FFFFFF]/35 bg-[#FFFFFF] p-5 text-[#18181B] shadow-[0_24px_48px_-20px_rgba(35,24,18,0.38)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[17px] font-semibold text-[#18181B]">
                  Coba Catat Transaksi Cepat
                </h2>
                {srcMeta && (
                  <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${srcMeta.badgeClass}`}>
                    {srcMeta.label}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-[#57534E]">
                Ketik catatan kas harian untuk melihat pemisahan kas usaha dan pengeluaran pribadi.
              </p>

              <form onSubmit={handleTestParse} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="landing-sample-input" className="text-[12px] font-medium text-[#18181B]">
                    Kalimat Transaksi
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="landing-sample-input"
                      type="text"
                      value={sampleText}
                      onChange={(e) => setSampleText(e.target.value)}
                      placeholder="Contoh: Jual katering 1.2jt"
                      className="h-11 w-full min-w-0 flex-1 rounded-[12px] border border-[#D6CFC7] bg-[#FAF8F5] px-3.5 text-[16px] text-[#18181B] focus:border-2 focus:border-[#D94E04]"
                    />
                    <button
                      type="submit"
                      disabled={parsing}
                      className="clearday-btn-primary inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-[14px] font-medium"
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
                      className="inline-flex min-h-[38px] items-center rounded-full bg-[#F3F1ED] px-3 py-1.5 text-left text-[12px] font-medium text-[#18181B] transition-colors hover:bg-[#FFF1E6] hover:text-[#D94E04] disabled:opacity-60"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </form>

              {parseErr && (
                <p role="alert" className="mt-3 rounded-[12px] bg-[#FDE7E5] px-3.5 py-2.5 text-[13px] font-medium text-[#C5221F]">
                  {parseErr}
                </p>
              )}

              {parseResult && (
                <div className="mt-4 rounded-[16px] bg-[#FAF8F5] p-4 ring-1 ring-[#E7E5E4]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {txMeta && (
                      <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${txMeta.badgeClass}`}>
                        {txMeta.label}
                      </span>
                    )}
                    <span className="text-[18px] font-semibold tabular-nums text-[#18181B]">
                      {formatIdr(parseResult.amount)}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                    <div>
                      <dt className="text-[#57534E]">Kategori</dt>
                      <dd className="font-medium text-[#18181B]">{parseResult.category}</dd>
                    </div>
                    <div>
                      <dt className="text-[#57534E]">Status Pemeriksaan</dt>
                      <dd className={`font-medium ${parseResult.is_flagged ? 'text-[#C5221F]' : 'text-[#176B39]'}`}>
                        {parseResult.is_flagged ? 'Perlu Konfirmasi Anda' : 'Kas Usaha Bersih'}
                      </dd>
                    </div>
                  </dl>
                  {parseResult.flag_reason && (
                    <p className="mt-2.5 rounded-[10px] bg-[#FFFFFF] px-3 py-2 text-[12px] text-[#57534E] ring-1 ring-[#E7E5E4]">
                      Catatan: {parseResult.flag_reason}
                    </p>
                  )}
                  <details className="mt-2.5 text-[12px] text-[#57534E]">
                    <summary className="inline-flex items-center font-medium text-[#57534E] hover:text-[#18181B]">
                      Detail Teknis
                    </summary>
                    <p className="mt-1 rounded-[10px] bg-[#FFFFFF] px-3 py-1.5 tabular-nums text-[#57534E] ring-1 ring-[#E7E5E4]">
                      Sumber: {parseResult.source} | Latensi: {parseResult.latency_ms ?? 0} ms
                    </p>
                  </details>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* L2: Bronze-Framed 2x2 Feature Grid + 3D Orbital Icon Cloud + Tilted Mockup + Dark Contour Card */}
      <section id="fitur" className="mt-16 pt-4">
        <ScrollFadeUp className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex h-7 items-center rounded-full bg-[#FFF1E6] px-3 text-[12px] font-semibold text-[#D94E04]">
              Keuangan Harian dalam Satu Tempat
            </span>
            <h2 className="mt-3 text-[26px] font-semibold tracking-[-0.02em] text-[#18181B] sm:text-[34px]">
              Semua yang Dibutuhkan UMKM untuk Siap KUR
            </h2>
            <p className="mt-2 text-[15px] text-[#57534E]">
              Dirancang hangat dan praktis untuk merapikan buku kas harian, memisahkan pengeluaran pribadi, dan menerbitkan berkas pengajuan KUR.
            </p>
          </div>
          <AppLink
            to="/masuk"
            className="warm-cta-pill min-h-[44px] shrink-0 py-1.5 pl-5 pr-2 text-[14px]"
          >
            <span>Buka Workspace</span>
            <span aria-hidden="true" className="warm-cta-pill-icon">
              <DiagonalArrowIcon className="h-3.5 w-3.5" />
            </span>
          </AppLink>
        </ScrollFadeUp>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Card 1: Tilted Isometric Mockup Clipping */}
          <ScrollFadeUp delay={0.04} className="h-full">
            <div className="warm-bronze-frame h-full">
              <article className="warm-bronze-inner warm-interactive-card flex flex-col justify-between overflow-hidden p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-[#18181B]">
                      Pembukuan Kas Harian Cepat
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#57534E]">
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

                {/* Tilted Mobile UI Preview clipped cleanly */}
                <div className="relative mt-6 h-[210px] overflow-hidden rounded-[16px] bg-[#FAF8F5] ring-1 ring-[#E7E5E4]">
                  <div
                    aria-hidden="true"
                    className="mx-auto mt-4 w-[86%] max-w-[300px] -rotate-6 rounded-[20px] border border-[#E7E5E4] bg-[#FFFFFF] p-4 shadow-[0_18px_36px_-18px_rgba(35,24,18,0.22)] transition-transform duration-300"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
                      <span>Kas Usaha Bulan Ini</span>
                      <span className="rounded-full bg-[#DFF5E4] px-2 py-0.5 text-[#176B39]">Aktif</span>
                    </div>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-[#18181B]">
                      Rp 34.500.000
                    </p>
                    <div className="mt-3 space-y-2 text-[11px]">
                      <div className="flex items-center justify-between rounded-[10px] bg-[#FAF8F5] px-2.5 py-1.5">
                        <span className="font-medium text-[#18181B]">Katering 140 box</span>
                        <span className="font-semibold tabular-nums text-[#176B39]">+Rp 4.200.000</span>
                      </div>
                      <div className="flex items-center justify-between rounded-[10px] bg-[#FDE7E5]/70 px-2.5 py-1.5">
                        <span className="font-medium text-[#C5221F]">Pulsa pribadi (Prive)</span>
                        <span className="font-semibold tabular-nums text-[#C5221F]">-Rp 250.000</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </ScrollFadeUp>

          {/* Card 2: 3D Rotating Orbital Icon Cloud */}
          <ScrollFadeUp delay={0.08} className="h-full">
            <div className="warm-bronze-frame h-full">
              <article className="warm-bronze-inner warm-interactive-card flex flex-col justify-between p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-[#18181B]">
                      Siap Terhubung ke Ekosistem Bank &amp; Pembayaran
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#57534E]">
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
            </div>
          </ScrollFadeUp>

          {/* Card 3: Dark Topographic Contour Simulation Card */}
          <ScrollFadeUp delay={0.12} className="h-full">
            <article className="warm-contour-card warm-interactive-card flex h-full flex-col justify-between rounded-[20px] border border-[#C8A282]/35 p-6">
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex h-6 items-center rounded-full bg-[#FFFFFF]/12 px-2.5 text-[11px] font-semibold text-[#FFD6A5]">
                    Simulasi Kapasitas KUR
                  </span>
                  <h3 className="mt-2.5 text-[19px] font-semibold tracking-[-0.015em] text-[#FFFFFF]">
                    Estimasi Angsuran &amp; Skor Kelayakan
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-[1.6] text-[#E6D5C3]">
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

              <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 rounded-[16px] border border-[#FFFFFF]/12 bg-[#FFFFFF]/8 p-4 backdrop-blur-xs">
                <div>
                  <p className="text-[11px] font-medium text-[#E6D5C3]">Contoh Skor Kesiapan</p>
                  <p className="mt-1 text-[28px] font-semibold leading-none tabular-nums text-[#FFFFFF]">
                    78<span className="text-[14px] font-normal text-[#E6D5C3]">/100</span>
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#FFD6A5]">Layak diajukan</p>
                </div>
                <div className="border-l border-[#FFFFFF]/15 pl-3">
                  <p className="text-[11px] font-medium text-[#E6D5C3]">Rasio Cicilan (DSR)</p>
                  <p className="mt-1 text-[28px] font-semibold leading-none tabular-nums text-[#F48C06]">
                    25,8%
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#E6D5C3]">Di bawah batas aman 35%</p>
                </div>
              </div>
            </article>
          </ScrollFadeUp>

          {/* Card 4: Interactive Folder Fan-Out Lift Card (HITL & Dossier PDF) */}
          <ScrollFadeUp delay={0.16} className="h-full">
            <div className="warm-bronze-frame h-full">
              <article className="warm-bronze-inner warm-interactive-card flex flex-col justify-between p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-[#18181B]">
                      Persetujuan Pemilik &amp; Paket Dossier PDF
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#57534E]">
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

                {/* Stacked Folder Fan-Out Illustration */}
                <div
                  aria-hidden="true"
                  className="relative mt-6 flex h-[170px] items-end justify-center overflow-hidden rounded-[16px] bg-[#FAF8F5] px-4 pt-6 ring-1 ring-[#E7E5E4]"
                >
                  <div className="warm-folder-layer warm-folder-layer-3 absolute bottom-7 w-[76%] rounded-t-[14px] border border-[#C8A282]/50 bg-[#F3E5D8] px-4 py-3 shadow-xs">
                    <span className="text-[11px] font-semibold text-[#785337]">03. Laporan Laba Rugi &amp; Pajak</span>
                  </div>
                  <div className="warm-folder-layer warm-folder-layer-2 absolute bottom-4 w-[82%] rounded-t-[14px] border border-[#E85D04]/30 bg-[#FFF1E6] px-4 py-3 shadow-xs">
                    <span className="text-[11px] font-semibold text-[#D94E04]">02. Verifikasi Pengeluaran Pribadi</span>
                  </div>
                  <div className="warm-folder-layer warm-folder-layer-1 relative z-10 w-[88%] rounded-t-[16px] border border-[#231812]/15 bg-[#231812] px-4 py-3.5 text-[#FFFFFF] shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold">01. Paket Dossier KUR Siap-Bank</span>
                      <span className="rounded-full bg-[#176B39] px-2 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                        Siap Cetak PDF
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </ScrollFadeUp>
        </div>
      </section>

      {/* Segmented Pill Toggle Section (Individu UMKM vs Pembina & Mitra Bank) */}
      <section className="mt-16">
        <ScrollFadeUp>
          <div className="rounded-[24px] border border-[#E7E5E4] bg-[#FFFFFF] p-6 shadow-[0_18px_38px_-24px_rgba(35,24,18,0.14)] sm:p-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div
                role="tablist"
                aria-label="Pilih segmen pengguna SiagaKur"
                className="inline-flex rounded-full bg-[#F3F1ED] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSegment === 'UMKM'}
                  onClick={() => setActiveSegment('UMKM')}
                  className={`min-h-[44px] rounded-full px-5 text-[14px] font-semibold transition-all duration-200 ${
                    activeSegment === 'UMKM'
                      ? 'bg-[#D94E04] text-[#FFFFFF] shadow-xs'
                      : 'text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  Pemilik UMKM
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSegment === 'MITRA'}
                  onClick={() => setActiveSegment('MITRA')}
                  className={`min-h-[44px] rounded-full px-5 text-[14px] font-semibold transition-all duration-200 ${
                    activeSegment === 'MITRA'
                      ? 'bg-[#D94E04] text-[#FFFFFF] shadow-xs'
                      : 'text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  Pembina &amp; Mitra Bank
                </button>
              </div>

              <span className="inline-flex h-7 items-center rounded-full bg-[#FFF1E6] px-3 text-[12px] font-semibold text-[#D94E04]">
                {segmentData.badge}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <h3 className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#18181B] sm:text-[26px]">
                  {segmentData.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#57534E]">
                  {segmentData.description}
                </p>
                <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {segmentData.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 rounded-[14px] bg-[#FAF8F5] px-3.5 py-3 text-[13px] font-medium text-[#18181B] ring-1 ring-[#E7E5E4]"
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

              <div className="flex flex-col items-start justify-between gap-4 rounded-[20px] bg-[#FAF8F5] p-5 ring-1 ring-[#E7E5E4] lg:col-span-4">
                <div className="flex items-center gap-3.5">
                  <SiagaMascotBadge size="lg" />
                  <div>
                    <p className="text-[14px] font-semibold text-[#18181B]">Asisten Siaga Aktif</p>
                    <p className="text-[12px] text-[#57534E]">
                      Panduan langkah demi langkah langsung di dalam workspace.
                    </p>
                  </div>
                </div>
                <AppLink
                  to={segmentData.ctaTo}
                  className="warm-cta-pill min-h-[44px] w-full justify-between py-1.5 pl-5 pr-2 text-[14px]"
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
      </section>

      {/* Interactive 4-Step How SiagaKur Works */}
      <section id="cara-kerja" className="mt-16 border-t border-[#E7E5E4] pt-14">
        <ScrollFadeUp className="max-w-2xl">
          <span className="inline-flex h-7 items-center rounded-full bg-[#FFF1E6] px-3 text-[12px] font-semibold text-[#D94E04]">
            Alur Kerja Terverifikasi
          </span>
          <h2 className="mt-3 text-[26px] font-semibold tracking-[-0.02em] text-[#18181B] sm:text-[32px]">
            Cara Kerja SiagaKur dalam 4 Tahap
          </h2>
          <p className="mt-2 text-[15px] text-[#57534E]">
            Klik setiap tahapan untuk melihat bagaimana catatan kas harian berubah menjadi berkas siap-bank.
          </p>
        </ScrollFadeUp>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <ScrollFadeUp delay={0.06} className="lg:col-span-5">
            <div className="relative pl-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-[5px] top-4 w-[2px] rounded-full bg-[#E7E5E4]"
              >
                <div
                  className="h-full w-full origin-top rounded-full bg-[#D94E04] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
                            ? 'border-[#D94E04] bg-[#D94E04]'
                            : 'border-[#C8A282] bg-[#FAF8F5]'
                        }`}
                      />
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveStepIdx(idx)}
                        className={`flex min-h-[72px] w-full items-start gap-3.5 rounded-[18px] border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#D94E04] bg-[#FFF1E6]/80 shadow-xs'
                            : 'border-[#E7E5E4] bg-[#FFFFFF] hover:border-[#C8A282] hover:bg-[#F3F1ED]/70'
                        }`}
                      >
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[13px] font-semibold tabular-nums ${
                            selected
                              ? 'bg-[#D94E04] text-[#FFFFFF]'
                              : 'bg-[#F3F1ED] text-[#18181B]'
                          }`}
                        >
                          {step.num}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[15px] font-semibold text-[#18181B]">
                            {step.title}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-[#57534E]">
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
            <div
              role="tabpanel"
              className="rounded-[24px] border border-[#E7E5E4] bg-[#FFFFFF] p-6 sm:p-8"
            >
              <span className="inline-flex h-7 items-center rounded-full bg-[#FFF1E6] px-3 text-[12px] font-semibold text-[#D94E04]">
                Tahap {activeStep.num}
              </span>
              <h3 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-[#18181B] sm:text-[25px]">
                {activeStep.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.65] text-[#57534E]">
                {activeStep.detail}
              </p>

              <ul className="mt-5 space-y-2.5">
                {activeStep.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2.5 rounded-[14px] bg-[#FAF8F5] px-4 py-3 text-[14px] text-[#18181B] ring-1 ring-[#E7E5E4]"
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

              <div className="mt-6">
                <AppLink
                  to={user ? activeStep.ctaTo : '/masuk'}
                  className="warm-cta-pill min-h-[44px] py-1.5 pl-5 pr-2 text-[14px]"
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
      </section>
    </main>
  );
}
