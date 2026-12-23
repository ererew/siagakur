import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { getPublicStats, parseTransaction } from '../api/client.js';
import InteractiveTiltCard from '../components/InteractiveTiltCard.jsx';
import LottieFeatureAccent from '../components/LottieFeatureAccent.jsx';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import SiagaLogo from '../components/SiagaLogo.jsx';
import { defaultHomeForRole, useAuth } from '../context/AuthContext.jsx';
import { AppLink } from '../lib/router.js';
import {
  ROLE_META,
  SOURCE_META,
  TX_TYPE_META,
  formatIdr,
} from '../utils/formatters.js';

const LIVE_SAMPLES = [
  {
    text: 'Terima pelunasan katering rapat 140 box 4.2jt',
    tag: 'Pemasukan',
    tagClass: 'bg-[#E6F6EF] text-[#0F6B4A]',
  },
  {
    text: 'Ambil kas toko 250rb buat pulsa pribadi',
    tag: 'Prive',
    tagClass: 'bg-[#FEE2E2] text-[#B91C1C]',
  },
  {
    text: 'Kulakan beras dan minyak goreng kemasan 3.6jt',
    tag: 'Beban',
    tagClass: 'bg-[#E4EEF8] text-[#1E3E72]',
  },
];

const INITIAL_PREVIEW_RESULT = {
  tx_type: 'INCOME',
  amount: 4200000,
  category: 'Penjualan Katering',
  is_flagged: false,
  flag_reason: null,
  source: 'RULE_FALLBACK',
  latency_ms: 0,
};

const UMKM_CAPABILITIES = [
  {
    id: 'bookkeeping',
    title: 'Pembukuan Kas Harian Cepat',
    recommended: true,
    focus: 'Catat pemasukan, beban usaha, dan pengeluaran pribadi dari kalimat sehari-hari tanpa rumus rumit',
    ctaLabel: 'Mulai Catat Kas',
    to: '/masuk',
  },
  {
    id: 'hitl',
    title: 'Verifikasi Prive & Persetujuan Pemilik',
    recommended: false,
    focus: 'Tinjau transaksi pribadi yang ditandai sistem dan berikan persetujuan Anda sebelum berkas pengajuan diterbitkan',
    ctaLabel: 'Coba Workspace UMKM',
    to: '/masuk',
  },
  {
    id: 'dossier',
    title: 'Simulasi Plafon & Paket Dokumen KUR',
    recommended: false,
    focus: 'Uji skenario plafon, tenor, dan rasio angsuran aman (DSR), lalu cetak Paket Dokumen Pengajuan KUR dalam format PDF',
    ctaLabel: 'Lihat Simulasi KUR',
    to: '/masuk',
  },
  {
    id: 'tax',
    title: 'Laporan Laba Rugi & Asisten Siaga',
    recommended: false,
    focus: 'Pantau laba bersih bulanan, estimasi PPh Final UMKM 0,5%, dan tanyakan rincian kesiapan usaha kapan saja',
    ctaLabel: 'Daftar Usaha UMKM Baru',
    to: '/daftar',
  },
];

const THREE_PILLARS = [
  {
    num: '01',
    tag: 'Catatan Harian',
    title: 'Tulis seperti catatan warung',
    body: 'Ketik pemasukan, belanja bahan, atau pengambilan pribadi dalam satu kalimat agar sistem langsung mengelompokkannya tanpa rumus rumit',
  },
  {
    num: '02',
    tag: 'Kalkulasi Pasti',
    title: 'Angsuran & DSR terukur akurat',
    body: 'Simulasi plafon, tenor, rasio cicilan terhadap laba, dan estimasi PPh Final 0,5% dihitung secara deterministik agar bebas selisih angka',
  },
  {
    num: '03',
    tag: 'Kendali Pemilik',
    title: 'Dossier terbuka atas izin Anda',
    body: 'Tidak ada penerbitan otomatis sehingga Anda memeriksa transaksi pribadi, menyetujui ringkasan, dan menentukan kapan berkas dibagikan ke bank',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Catat Kas dengan Bahasa Sehari-hari',
    summary: 'Tulis transaksi seperti di buku warung atau chat pelanggan',
    detail:
      'Ketik catatan sederhana seperti "Jual katering 1.2jt" atau "Tarik kas 200rb buat pulsa pribadi" agar sistem langsung membaca nominal, kategori, serta memisahkan keperluan pribadi dari kas usaha',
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
    summary: 'Ketahui skor kelayakan, rasio cicilan, dan estimasi pajak usaha',
    detail:
      'Setiap transaksi otomatis menghitung laba bersih bulanan, angsuran KUR, rasio cicilan terhadap laba, rekomendasi plafon aman, hingga estimasi ambang bebas pajak UMKM',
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
    summary: 'Anda memegang kendali penuh sebelum berkas bank dibuka',
    detail:
      'Sistem menandai transaksi yang masih meragukan agar Anda bisa mengecek atau mengubah kategorinya terlebih dahulu sebelum menyetujui penerbitan Dossier KUR secara eksplisit',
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
    summary: 'Mitra bank dan pembina hanya melihat data sesuai izin privasi',
    detail:
      'Nyalakan izin akses bank hanya saat Anda siap mengajukan KUR agar analis bank dapat meninjau ringkasan Dossier tanpa pernah melihat catatan transaksi harian Anda',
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
      'Tanpa rumus akuntansi rumit, cukup catat transaksi harian, konfirmasi item pribadi yang ditandai, dan cetak Dossier KUR siap diajukan ke bank',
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
      'Dinas pembina melihat ringkasan agregat kecamatan untuk menentukan prioritas pendampingan, sementara analis bank hanya meninjau Dossier dari UMKM yang memberi izin akses',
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
  const dim = size === 'lg' ? 'h-16 w-16 rounded-[18px] p-2.5' : 'h-6 w-6 rounded-full p-1';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border border-[#CFDEEE] bg-[#FFFFFF] shadow-[0_6px_16px_-8px_rgba(16,35,65,0.16)] ${dim}`}
    >
      <SiagaLogo variant="light" className="h-full w-full" />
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
  const prefersReduced = useReducedMotion();
  const heroRef = useRef(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroCopyY = useTransform(heroScrollProgress, [0, 1], [0, -18]);
  const heroCardY = useTransform(heroScrollProgress, [0, 1], [0, 22]);

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [sampleText, setSampleText] = useState(LIVE_SAMPLES[0].text);
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState(INITIAL_PREVIEW_RESULT);
  const [parseErr, setParseErr] = useState('');

  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeSegment, setActiveSegment] = useState('UMKM');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const statsData = await getPublicStats();
        if (!active) return;
        setStats(statsData);
      } catch (err) {
        if (active) {
          setStatsError(err.message || 'Gagal memuat statistik ekosistem.');
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    })();

    const scheduleIdle =
      typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function'
        ? (cb) => window.requestIdleCallback(cb, { timeout: 2500 })
        : (cb) => window.setTimeout(cb, 1500);
    const cancelIdle =
      typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function'
        ? (id) => window.cancelIdleCallback(id)
        : (id) => window.clearTimeout(id);

    const idleId = scheduleIdle(() => {
      parseTransaction(LIVE_SAMPLES[0])
        .then((res) => {
          if (active && res?.parsed) {
            setParseResult(res.parsed);
          }
        })
        .catch(() => {});
    });

    return () => {
      active = false;
      cancelIdle(idleId);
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
    <main id="main-workspace" className="bg-[#EEF4FB] text-[#102341]">
      {/* Band 1: Midnight Navy Canvas + Layered Hero Container */}
      <div className="mx-auto max-w-[1312px] px-4 pb-12 pt-6 sm:px-6 md:pt-8 lg:px-8">
        <section ref={heroRef} className="nera-hero-surface p-6 sm:p-10 lg:p-14">
          <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <motion.div
              style={prefersReduced ? undefined : { y: heroCopyY }}
              className="min-w-0 lg:col-span-7"
            >
              <div className="nera-eyebrow-badge inline-flex items-center gap-2 pl-1.5 pr-3 text-[13px] font-medium text-[#E6EDF5]">
                <SiagaMascotBadge size="sm" />
                <span>Pendamping Pembukuan &amp; Kesiapan KUR UMKM</span>
              </div>

              <h1 className="nera-display-xl mt-6 text-[#FFFFFF]">
                <span className="block overflow-hidden pb-1">
                  <span className="clearday-hero-rise" style={{ animationDelay: '60ms' }}>
                    Kas UMKM Rapi,
                  </span>
                </span>
                <span className="block overflow-hidden pb-1.5">
                  <span className="clearday-hero-rise text-[#C8D4E3]" style={{ animationDelay: '150ms' }}>
                    KUR Lebih Siap
                  </span>
                </span>
              </h1>

              <p
                className="clearday-hero-fade mt-6 max-w-[58ch] text-[16px] leading-relaxed text-[#E6EDF5] sm:text-[18px]"
                style={{ animationDelay: '240ms' }}
              >
                Catat kas harian usaha dengan bahasa sehari-hari, pantau rasio cicilan aman, dan
                terbitkan Dossier KUR resmi atas persetujuan Anda
              </p>

              <div
                className="clearday-hero-fade mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
                style={{ animationDelay: '320ms' }}
              >
                {user ? (
                  <>
                    <AppLink
                      to={defaultHomeForRole(user.role)}
                      className="nera-btn-hero-white pl-5 pr-2 text-[14px] md:text-[15px]"
                    >
                      <span>Buka Portal {ROLE_META[user.role]?.shortLabel || 'Saya'}</span>
                      <span aria-hidden="true" className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#EEF4FB] text-[#1E3E72]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                    <AppLink
                      to="/masuk"
                      className="nera-btn-outline-hero text-[15px]"
                    >
                      <span>Ganti Akun</span>
                      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#DCE5F0] text-[#1E3E72]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                  </>
                ) : (
                  <>
                    <AppLink
                      to="/masuk"
                      className="nera-btn-hero-white pl-5 pr-2 text-[14px] md:text-[15px]"
                    >
                      <span>Masuk &amp; Coba UMKM</span>
                      <span aria-hidden="true" className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#EEF4FB] text-[#1E3E72]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                    <AppLink
                      to="/daftar"
                      className="nera-btn-outline-hero text-[15px]"
                    >
                      <span>Daftar Usaha Baru</span>
                      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#DCE5F0] text-[#1E3E72]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                  </>
                )}
              </div>

              {/* Measured Live Counters */}
              <div className="mt-8 min-h-[78px] border-t border-[#C8D4E3]/25 pt-6">
                {statsLoading ? (
                  <p className="text-[13px] text-[#C8D4E3]">Memuat ringkasan data</p>
                ) : statsError ? (
                  <p className="text-[13px] text-[#FCA5A5]">{statsError}</p>
                ) : stats ? (
                  <dl className="grid grid-cols-3 gap-4 sm:max-w-lg">
                    <div>
                      <dt className="text-[12px] font-medium text-[#C8D4E3]">UMKM Terdaftar</dt>
                      <dd className="mt-1 text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[34px]">
                        {stats.total_umkm}
                      </dd>
                    </div>
                    <div className="border-l border-[#C8D4E3]/25 pl-4">
                      <dt className="text-[12px] font-medium text-[#C8D4E3]">Dossier Disetujui</dt>
                      <dd className="mt-1 text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#FFFFFF] sm:text-[34px]">
                        {stats.approved_dossier_count}
                      </dd>
                    </div>
                    <div className="border-l border-[#C8D4E3]/25 pl-4">
                      <dt className="text-[12px] font-medium text-[#C8D4E3]">Rata-rata Skor</dt>
                      <dd className="mt-1 text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#E6EDF5] sm:text-[34px]">
                        {stats.avg_score}
                        <span className="text-[15px] font-medium text-[#C8D4E3]">/100</span>
                      </dd>
                    </div>
                  </dl>
                ) : null}
              </div>
            </motion.div>

            {/* Live Interactive Parser Preview Card (Midnight Navy Surface) */}
            <motion.div
              style={prefersReduced ? undefined : { y: heroCardY }}
              className="min-w-0 lg:col-span-5"
            >
              <div className="siaga-glossy-card rounded-[20px] p-6 text-[#102341] shadow-[0_24px_80px_0_rgba(3,9,20,0.55)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[20px] font-bold leading-[1.2] tracking-[0.01em] text-[#102341]">
                    Coba Catat Transaksi Cepat
                  </h2>
                  {srcMeta && (
                    <span className={`inline-flex h-7 items-center rounded-md px-3 text-[12px] font-semibold ${srcMeta.badgeClass}`}>
                      {srcMeta.label}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 max-w-[60ch] text-[14px] leading-relaxed text-[#4F6482]">
                  Ketik catatan kas harian untuk melihat pemisahan kas usaha dan pengeluaran pribadi
                </p>

                <form onSubmit={handleTestParse} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="landing-sample-input" className="text-[12px] font-semibold text-[#102341]">
                      Kalimat Transaksi
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        id="landing-sample-input"
                        type="text"
                        value={sampleText}
                        onChange={(e) => setSampleText(e.target.value)}
                        placeholder="Contoh: Jual katering 1.2jt"
                        className="h-11 w-full min-w-0 flex-1 rounded-[10px] border border-[#CFDEEE] bg-[#EEF4FB] px-3.5 text-[14px] font-medium text-[#102341] placeholder:text-[#6C809C] focus:border-[#1E3E72] focus:bg-[#FFFFFF]"
                      />
                      <button
                        type="submit"
                        disabled={parsing}
                        className="clearday-btn-primary inline-flex h-11 shrink-0 items-center justify-center rounded-[10px] px-5 text-[14px] font-semibold"
                      >
                        {parsing ? 'Membaca' : 'Analisis'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[12px] font-medium text-[#4F6482]">
                      Atau pilih contoh cepat
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {LIVE_SAMPLES.map((item) => {
                        const isSelected = sampleText.trim() === item.text;
                        return (
                          <button
                            key={item.text}
                            type="button"
                            disabled={parsing}
                            onClick={() => {
                              setSampleText(item.text);
                              handleTestParse(null, item.text);
                            }}
                            className={`flex min-h-[42px] w-full items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2 text-left text-[13px] font-medium leading-snug transition-[background-color,border-color,box-shadow] duration-200 disabled:opacity-60 ${
                              isSelected
                                ? 'border-[#1E3E72] bg-[#E4EEF8] text-[#102341] shadow-[0_2px_8px_-4px_rgba(30,62,114,0.2)]'
                                : 'border-[#CFDEEE] bg-[#F7FAFE] text-[#102341] hover:border-[#9FB1C8] hover:bg-[#E4EEF8]/80'
                            }`}
                          >
                            <span className="min-w-0 flex-1 truncate">{item.text}</span>
                            <span
                              className={`inline-flex h-5 shrink-0 items-center rounded-md px-2 text-[11px] font-semibold ${item.tagClass}`}
                            >
                              {item.tag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </form>

                {parseErr && (
                  <p role="alert" className="mt-3 rounded-[8px] border border-[#F5B5B5] bg-[#FEE2E2] px-3.5 py-2.5 text-[13px] font-medium text-[#B91C1C]">
                    {parseErr}
                  </p>
                )}

                {parseResult && (
                  <div className="mt-4 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/90 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {txMeta && (
                        <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${txMeta.badgeClass}`}>
                          {txMeta.label}
                        </span>
                      )}
                      <span className="text-[20px] font-bold tracking-[-0.02em] tabular-nums text-[#102341]">
                        {formatIdr(parseResult.amount)}
                      </span>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                      <div>
                        <dt className="text-[#4F6482]">Kategori</dt>
                        <dd className="font-semibold text-[#102341]">{parseResult.category}</dd>
                      </div>
                      <div>
                        <dt className="text-[#4F6482]">Status Pemeriksaan</dt>
                        <dd className={`font-semibold ${parseResult.is_flagged ? 'text-[#B91C1C]' : 'text-[#0F6B4A]'}`}>
                          {parseResult.is_flagged ? 'Perlu Konfirmasi Anda' : 'Kas Usaha Bersih'}
                        </dd>
                      </div>
                    </dl>
                    {parseResult.flag_reason && (
                      <p className="mt-2.5 rounded-[8px] border border-[#CFDEEE] bg-[#FFFFFF] px-3 py-2 text-[12px] text-[#4F6482]">
                        Catatan: {parseResult.flag_reason}
                      </p>
                    )}
                    <details className="mt-2.5 text-[12px] text-[#4F6482]">
                      <summary className="inline-flex items-center font-medium text-[#4F6482] hover:text-[#102341]">
                        Detail Teknis
                      </summary>
                      <p className="mt-1 rounded-[8px] border border-[#CFDEEE] bg-[#FFFFFF] px-3 py-1.5 font-mono tabular-nums text-[#4F6482]">
                        Sumber: {parseResult.source} | Latensi: {parseResult.latency_ms ?? 0} ms
                      </p>
                    </details>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </section>
      </div>

      {/* Band 2: Split Color-Block 3-Column Feature Pillars Grid */}
      <section className="nera-split-band py-16">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {THREE_PILLARS.map((pillar, idx) => (
              <ScrollFadeUp key={pillar.num} delay={idx * 0.05} className="h-full">
                <InteractiveTiltCard
                  as="article"
                  maxTilt={4}
                  className="siaga-glossy-card flex h-full flex-col justify-between rounded-[20px] p-6 sm:p-8"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-7 items-center rounded-full border border-[#B8C6D8] bg-[#DCE5F0] px-3 text-[12px] font-bold text-[#1E3E72]">
                        {pillar.tag}
                      </span>
                      <span className="text-[13px] font-extrabold tabular-nums text-[#4F6482]">
                        {pillar.num}
                      </span>
                    </div>
                    <h2 className="nera-heading-sm mt-4 text-[#102341]">
                      {pillar.title}
                    </h2>
                    <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[#4F6482]">
                      {pillar.body}
                    </p>
                  </div>
                </InteractiveTiltCard>
              </ScrollFadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3: Clean 2x2 Capability Grid (Semua yang Dibutuhkan UMKM untuk Siap KUR) */}
      <section id="fitur" className="border-t border-[#CFDEEE]/70 bg-[#EEF4FB] py-16 md:py-20">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
          <ScrollFadeUp className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h2 className="nera-display-sm text-[#102341]">
                Semua yang Dibutuhkan UMKM untuk Siap KUR
              </h2>
              <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[#4F6482]">
                Satu ruang kerja terpadu untuk merapikan pembukuan harian, memisahkan kas pribadi, dan menyiapkan berkas pengajuan KUR
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 md:justify-end">
              <div className="siaga-glossy-card no-print inline-flex items-center gap-3 rounded-[14px] px-3.5 py-2">
                <LottieFeatureAccent speed={0.55} className="h-[46px] w-[74px]" />
                <div className="pr-1">
                  <p className="text-[12px] font-bold text-[#1E3E72]">
                    Siap KUR
                  </p>
                  <p className="text-[12px] font-medium text-[#4F6482]">
                    Kas rapi &amp; terverifikasi
                  </p>
                </div>
              </div>
              <AppLink
                to="/masuk"
                className="clearday-btn-primary inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[10px] px-6 text-[14px] font-bold"
              >
                Masuk ke Workspace
              </AppLink>
            </div>
          </ScrollFadeUp>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {UMKM_CAPABILITIES.map((card, idx) => (
              <ScrollFadeUp key={card.id} delay={idx * 0.06} className="h-full">
                <InteractiveTiltCard
                  as="article"
                  maxTilt={3.5}
                  className={`siaga-glossy-card flex h-full flex-col justify-between rounded-[20px] p-6 sm:p-8 ${
                    card.recommended
                      ? 'clearday-sheen-surface border border-[#B8C6D8] shadow-[0_14px_34px_-18px_rgba(143,180,227,0.22)]'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="nera-heading-sm text-[#102341]">
                        {card.title}
                      </h3>
                      {card.recommended && (
                        <span className="inline-flex h-6 shrink-0 items-center rounded-md border border-[#B8C6D8] bg-[#DCE5F0] px-3 text-[12px] font-bold text-[#1E3E72]">
                          Mulai Cepat
                        </span>
                      )}
                    </div>
                    <p className="mt-3 max-w-[65ch] text-[14px] leading-relaxed text-[#4F6482]">{card.focus}</p>
                  </div>
                  <div className="mt-6">
                    <AppLink
                      to={card.to}
                      className={
                        card.recommended
                          ? 'clearday-btn-primary inline-flex min-h-[44px] items-center rounded-[10px] px-5 text-[13px] font-bold'
                          : 'inline-flex min-h-[44px] items-center rounded-[10px] border border-[#CFDEEE] bg-[#EEF4FB] px-5 text-[13px] font-semibold text-[#102341] transition-colors hover:border-[#9FB1C8]/50 hover:bg-[#DCE5F0] hover:text-[#1E3E72]'
                      }
                    >
                      {card.ctaLabel}
                    </AppLink>
                  </div>
                </InteractiveTiltCard>
              </ScrollFadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* Band 4: Midnight Navy - Segmented Toggle Showcase */}
      <section className="bg-[#EEF4FB] py-16 md:py-20">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
          <ScrollFadeUp>
            <InteractiveTiltCard tilt={false} className="siaga-glossy-card rounded-[20px] p-6 sm:p-8 lg:p-10">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div
                  role="tablist"
                  aria-label="Pilih segmen pengguna SiagaKur"
                  className="inline-flex rounded-[12px] bg-[#EEF4FB] p-1 ring-1 ring-[#CFDEEE]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSegment === 'UMKM'}
                    onClick={() => setActiveSegment('UMKM')}
                    className={`min-h-[42px] whitespace-nowrap rounded-[9px] px-5 text-[14px] font-bold transition-[background-color,color,box-shadow] duration-200 ${
                      activeSegment === 'UMKM'
                        ? 'bg-[#1E3E72] text-[#FFFFFF] shadow-xs'
                        : 'text-[#4F6482] hover:text-[#102341]'
                    }`}
                  >
                    Pemilik UMKM
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSegment === 'MITRA'}
                    onClick={() => setActiveSegment('MITRA')}
                    className={`min-h-[42px] whitespace-nowrap rounded-[9px] px-5 text-[14px] font-bold transition-[background-color,color,box-shadow] duration-200 ${
                      activeSegment === 'MITRA'
                        ? 'bg-[#1E3E72] text-[#FFFFFF] shadow-xs'
                        : 'text-[#4F6482] hover:text-[#102341]'
                    }`}
                  >
                    Pembina &amp; Mitra Bank
                  </button>
                </div>

                <span className="inline-flex h-8 items-center rounded-md border border-[#B8C6D8] bg-[#DCE5F0] px-3.5 text-[12px] font-bold text-[#1E3E72]">
                  {segmentData.badge}
                </span>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8">
                  <h3 className="text-[28px] font-bold leading-[1.14] tracking-[0.005em] text-[#102341] sm:text-[34px]">
                    {segmentData.title}
                  </h3>
                  <p className="mt-3 max-w-[65ch] text-[16px] leading-relaxed text-[#4F6482]">
                    {segmentData.description}
                  </p>
                  <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {segmentData.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/85 px-4 py-3.5 text-[13px] font-medium leading-snug text-[#102341]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#E6F6EF] text-[#0F6B4A]"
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

                <div className="flex flex-col items-start justify-between gap-6 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/90 p-6 lg:col-span-4">
                  <div className="flex items-center gap-3.5">
                    <SiagaMascotBadge size="lg" />
                    <div>
                      <p className="text-[15px] font-bold text-[#102341]">Asisten Siaga Aktif</p>
                      <p className="text-[13px] text-[#4F6482]">
                        Panduan langkah demi langkah langsung di dalam workspace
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
            </InteractiveTiltCard>
          </ScrollFadeUp>
        </div>
      </section>

      {/* Band 5: Elevated Midnight Navy Surface (#10223F) - Interactive 4-Step How SiagaKur Works */}
      <section id="cara-kerja" className="border-t border-[#CFDEEE]/70 bg-[#E4EEF8] py-16 md:py-20">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
          <ScrollFadeUp className="max-w-3xl">
            <span className="inline-flex h-8 items-center rounded-md border border-[#B8C6D8] bg-[#DCE5F0] px-3.5 text-[12px] font-bold text-[#1E3E72]">
              Alur Kerja Terverifikasi
            </span>
            <h2 className="nera-display-sm mt-3 text-[#102341]">
              Cara Kerja SiagaKur dalam 4 Tahap
            </h2>
            <p className="mt-3 max-w-[65ch] text-[16px] leading-relaxed text-[#4F6482]">
              Klik setiap tahapan untuk melihat bagaimana catatan kas harian berubah menjadi berkas siap-bank
            </p>
          </ScrollFadeUp>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <ScrollFadeUp delay={0.06} className="lg:col-span-5">
              <div className="relative pl-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-[5px] top-4 w-[2px] rounded-full bg-[#CFDEEE]"
                >
                  <div
                    className="h-full w-full origin-top rounded-full bg-[#1E3E72] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
                              ? 'border-[#1E3E72] bg-[#1E3E72]'
                              : 'border-[#CFDEEE] bg-[#EEF4FB]'
                          }`}
                        />
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveStepIdx(idx)}
                          className={`flex min-h-[76px] w-full items-start gap-3.5 rounded-[14px] border p-4 text-left transition-[border-color,background-color,box-shadow] duration-200 ${
                            selected
                              ? 'border-[#B8C6D8] bg-[#DCE5F0] shadow-[0_12px_28px_-12px_rgba(3,9,20,0.45)]'
                              : 'border-[#CFDEEE] bg-[#FFFFFF] hover:border-[#9FB1C8]/40'
                          }`}
                        >
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[13px] font-bold tabular-nums ${
                              selected
                                ? 'bg-[#1E3E72] text-[#FFFFFF]'
                                : 'bg-[#EEF4FB] text-[#102341]'
                            }`}
                          >
                            {step.num}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[15px] font-bold text-[#102341]">
                              {step.title}
                            </span>
                            <span className="mt-0.5 block text-[13px] text-[#4F6482]">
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
              <div role="tabpanel" className="siaga-glossy-card rounded-[20px] p-6 sm:p-8">
                <span className="inline-flex h-8 items-center rounded-full border border-[#B8C6D8] bg-[#DCE5F0] px-3.5 text-[12px] font-bold text-[#1E3E72]">
                  Tahap {activeStep.num}
                </span>
                <h3 className="nera-heading-sm mt-4 text-[#102341]">
                  {activeStep.title}
                </h3>
                <p className="mt-3 max-w-[65ch] text-[16px] leading-relaxed text-[#4F6482]">
                  {activeStep.detail}
                </p>

                <ul className="mt-6 space-y-3">
                  {activeStep.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 rounded-[14px] border border-[#CFDEEE] bg-[#EEF4FB]/85 px-4 py-3.5 text-[14px] font-medium text-[#102341]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F6EF] text-[#0F6B4A]"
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

      {/* Band 6: Rounded Midnight Navy CTA Card */}
      <section className="bg-[#EEF4FB] py-16 md:py-20">
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
          <ScrollFadeUp>
            <div className="nera-dark-cta-band siaga-glossy-navy relative overflow-hidden rounded-[24px] border border-[#C8D4E3]/28 p-6 shadow-[0_24px_60px_-24px_rgba(16,35,65,0.42)] sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
                <div className="lg:col-span-7">
                  <h2 className="text-[34px] font-bold leading-[1.06] tracking-[0.015em] text-[#FFFFFF] sm:text-[44px]">
                    Siap Rapikan Pembukuan Usaha Anda Hari Ini?
                  </h2>
                  <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-[#C8D4E3] sm:text-[16px]">
                    Pisahkan kas usaha dari kebutuhan pribadi dan susun berkas pengajuan KUR yang jelas dalam satu workspace
                  </p>
                  <div className="mt-8">
                    <AppLink
                      to={user ? defaultHomeForRole(user.role) : '/masuk'}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2.5 whitespace-nowrap rounded-[10px] border border-[#DCE4EE] bg-gradient-to-b from-[#EFF3F8] to-[#C8D4E3] py-1.5 pl-6 pr-2 text-[14px] font-bold text-[#102341] shadow-[0_12px_26px_0_rgba(10,22,43,0.3)] transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98]"
                    >
                      <span>{user ? 'Buka Portal Aktif' : 'Mulai Sekarang'}</span>
                      <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#1E3E72] text-[#FFFFFF]">
                        <DiagonalArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </AppLink>
                  </div>
                </div>

                <div className="flex flex-col divide-y divide-[#C8D4E3]/20 rounded-[18px] border border-[#C8D4E3]/25 bg-[#102341]/45 px-5 py-2 backdrop-blur-xs lg:col-span-5">
                  <AppLink
                    to="/masuk"
                    className="group flex min-h-[64px] items-center justify-between gap-4 py-3 text-[18px] font-semibold tracking-[0.005em] text-[#FFFFFF] transition-colors hover:text-[#C8D4E3] sm:text-[20px]"
                  >
                    <span>Coba Akun Demo UMKM</span>
                    <span aria-hidden="true" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#C8D4E3]/40 text-[#E6EDF5] transition-[border-color,background-color,color] duration-200 group-hover:border-[#E6EDF5] group-hover:bg-[#E6EDF5] group-hover:text-[#102341]">
                      <DiagonalArrowIcon className="h-4 w-4" />
                    </span>
                  </AppLink>
                  <AppLink
                    to="/daftar"
                    className="group flex min-h-[64px] items-center justify-between gap-4 py-3 text-[18px] font-semibold tracking-[0.005em] text-[#FFFFFF] transition-colors hover:text-[#C8D4E3] sm:text-[20px]"
                  >
                    <span>Daftar Usaha Baru</span>
                    <span aria-hidden="true" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#C8D4E3]/40 text-[#E6EDF5] transition-[border-color,background-color,color] duration-200 group-hover:border-[#E6EDF5] group-hover:bg-[#E6EDF5] group-hover:text-[#102341]">
                      <DiagonalArrowIcon className="h-4 w-4" />
                    </span>
                  </AppLink>
                </div>
              </div>
            </div>
          </ScrollFadeUp>
        </div>
      </section>
    </main>
  );
}
