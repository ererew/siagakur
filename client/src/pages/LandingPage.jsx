import { useEffect, useRef, useState } from 'react';
import { annotate } from 'rough-notation';
import { getPublicStats, parseTransaction } from '../api/client.js';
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

const UMKM_CAPABILITIES = [
  {
    id: 'bookkeeping',
    title: 'Pembukuan Kas Harian Cepat',
    recommended: true,
    focus: 'Catat pemasukan, beban usaha, dan pengeluaran pribadi dari kalimat sehari-hari tanpa rumus rumit.',
    ctaLabel: 'Mulai Catat Kas',
    to: '/masuk',
  },
  {
    id: 'hitl',
    title: 'Verifikasi Prive & Persetujuan Pemilik',
    recommended: false,
    focus: 'Tinjau transaksi pribadi yang ditandai sistem dan berikan persetujuan Anda sebelum berkas pengajuan diterbitkan.',
    ctaLabel: 'Coba Workspace UMKM',
    to: '/masuk',
  },
  {
    id: 'dossier',
    title: 'Simulasi Plafon & Paket Dokumen KUR',
    recommended: false,
    focus: 'Uji skenario plafon, tenor, dan rasio angsuran aman (DSR), lalu cetak Paket Dokumen Pengajuan KUR dalam format PDF.',
    ctaLabel: 'Lihat Simulasi KUR',
    to: '/masuk',
  },
  {
    id: 'tax',
    title: 'Laporan Laba Rugi & Asisten Siaga',
    recommended: false,
    focus: 'Pantau laba bersih bulanan, estimasi PPh Final UMKM 0,5%, dan tanyakan rincian kesiapan usaha kapan saja.',
    ctaLabel: 'Daftar Usaha UMKM Baru',
    to: '/daftar',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const heroSectionRef = useRef(null);
  const accentRef = useRef(null);

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [sampleText, setSampleText] = useState(LIVE_SAMPLES[0]);
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [parseErr, setParseErr] = useState('');

  const [activeStepIdx, setActiveStepIdx] = useState(0);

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

  useEffect(() => {
    const el = accentRef.current;
    if (!el) return undefined;

    let cancelled = false;
    let annotation = null;
    let resizeTimer = null;
    let rafId = null;

    const mountAnnotation = (shouldAnimate) => {
      if (cancelled || !accentRef.current) return;
      annotation?.remove();
      const prefersReducedMotion =
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
      annotation = annotate(accentRef.current, {
        type: 'underline',
        color: '#1257E3',
        strokeWidth: 1.75,
        iterations: 1,
        multiline: true,
        padding: [0, 0, 2, 0],
        animate: shouldAnimate && !prefersReducedMotion,
        animationDuration: 600,
      });
      annotation.show();
      document
        .querySelectorAll('svg.rough-annotation')
        .forEach((svg) => svg.setAttribute('aria-hidden', 'true'));
    };

    const scheduleRemount = (shouldAnimate = false) => {
      clearTimeout(resizeTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeTimer = setTimeout(() => {
        rafId = requestAnimationFrame(() => mountAnnotation(shouldAnimate));
      }, 80);
    };

    const onResize = () => scheduleRemount(false);

    let heroRiseTimer = null;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          heroRiseTimer = setTimeout(() => {
            rafId = requestAnimationFrame(() => mountAnnotation(true));
          }, 700);
        }
      });
    } else {
      heroRiseTimer = setTimeout(() => {
        rafId = requestAnimationFrame(() => mountAnnotation(true));
      }, 700);
    }

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      let initialObserved = false;
      resizeObserver = new ResizeObserver(() => {
        if (!initialObserved) {
          initialObserved = true;
          return;
        }
        scheduleRemount(false);
      });
      if (heroSectionRef.current) {
        resizeObserver.observe(heroSectionRef.current);
      }
      resizeObserver.observe(el);
    }

    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      clearTimeout(resizeTimer);
      clearTimeout(heroRiseTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      annotation?.remove();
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

  function handleSpotlightMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--y', `${event.clientY - rect.top}px`);
  }

  const activeStep = WORKFLOW_STEPS[activeStepIdx] || WORKFLOW_STEPS[0];
  const timelineScale = (activeStepIdx + 1) / WORKFLOW_STEPS.length;
  const txMeta = parseResult ? TX_TYPE_META[parseResult.tx_type] || TX_TYPE_META.EXPENSE : null;
  const srcMeta = parseResult
    ? SOURCE_META[parseResult.source] || SOURCE_META.RULE_FALLBACK
    : null;

  return (
    <main id="main-workspace" className="mx-auto max-w-[1160px] px-5 pb-20 pt-24 md:px-8 md:pt-28">
      {/* Hero Asymmetric Split */}
      <section ref={heroSectionRef} className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="min-w-0 lg:col-span-7">
          <h1 className="text-[32px] font-medium leading-[1.15] tracking-[-0.03em] text-[#0B1220] sm:text-[40px] lg:text-[46px]">
            <span className="block overflow-hidden">
              <span className="clearday-hero-rise" style={{ animationDelay: '60ms' }}>
                Pembukuan Harian UMKM Menjadi
              </span>
            </span>
            <span className="block overflow-hidden pb-1.5">
              <span className="clearday-hero-rise" style={{ animationDelay: '150ms' }}>
                <span ref={accentRef} className="text-[#1257E3]">
                  Dossier KUR Siap-Bank
                </span>
              </span>
            </span>
          </h1>

          <p
            className="clearday-hero-fade mt-4 max-w-xl text-[16px] leading-[1.6] text-[#5A6475] sm:text-[17px]"
            style={{ animationDelay: '240ms' }}
          >
            Rapikan kas harian usaha, ukur kesiapan KUR, dan bagikan berkas resmi ke bank atas izin Anda.
          </p>

          <div
            className="clearday-hero-fade mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            style={{ animationDelay: '320ms' }}
          >
            {user ? (
              <>
                <AppLink
                  to={defaultHomeForRole(user.role)}
                  className="clearday-cta-wipe h-12 rounded-full px-6 text-[15px] font-medium"
                >
                  <span className="clearday-cta-wipe-base">
                    <span>Buka Portal {ROLE_META[user.role]?.shortLabel || 'Saya'}</span>
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                    </svg>
                  </span>
                  <span aria-hidden="true" className="clearday-cta-wipe-invert">
                    <span>Buka Portal {ROLE_META[user.role]?.shortLabel || 'Saya'}</span>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                    </svg>
                  </span>
                </AppLink>
                <AppLink
                  to="/masuk"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-[#7C8799] bg-[#FFFFFF] px-6 text-[15px] font-medium text-[#0B1220] transition-colors hover:border-[#0B1220] hover:bg-[#EEF2F8]"
                >
                  Ganti Akun
                </AppLink>
              </>
            ) : (
              <>
                <AppLink
                  to="/masuk"
                  className="clearday-cta-wipe h-12 rounded-full px-6 text-[15px] font-medium"
                >
                  <span className="clearday-cta-wipe-base">
                    <span>Masuk Akun & Coba UMKM</span>
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                    </svg>
                  </span>
                  <span aria-hidden="true" className="clearday-cta-wipe-invert">
                    <span>Masuk Akun & Coba UMKM</span>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                    </svg>
                  </span>
                </AppLink>
                <AppLink
                  to="/daftar"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-[#7C8799] bg-[#FFFFFF] px-6 text-[15px] font-medium text-[#0B1220] transition-colors hover:border-[#0B1220] hover:bg-[#EEF2F8]"
                >
                  Daftar Usaha UMKM Baru
                </AppLink>
              </>
            )}
          </div>

          {/* Live Counters */}
          <div className="mt-8 border-t border-[#0B1220]/10 pt-6">
            {statsLoading ? (
              <p className="text-[13px] text-[#5A6475]">Memuat ringkasan data...</p>
            ) : statsError ? (
              <p className="text-[13px] text-[#C5221F]">{statsError}</p>
            ) : stats ? (
              <dl className="grid grid-cols-3 gap-4 sm:max-w-lg">
                <div>
                  <dt className="text-[12px] font-medium text-[#5A6475]">UMKM Terdaftar</dt>
                  <dd className="mt-1 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-[#0B1220] sm:text-[30px]">
                    {stats.total_umkm}
                  </dd>
                </div>
                <div className="border-l border-[#0B1220]/10 pl-4">
                  <dt className="text-[12px] font-medium text-[#5A6475]">Dossier Disetujui</dt>
                  <dd className="mt-1 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-[#176B39] sm:text-[30px]">
                    {stats.approved_dossier_count}
                  </dd>
                </div>
                <div className="border-l border-[#0B1220]/10 pl-4">
                  <dt className="text-[12px] font-medium text-[#5A6475]">Rata-rata Skor</dt>
                  <dd className="mt-1 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-[#1257E3] sm:text-[30px]">
                    {stats.avg_score}
                    <span className="text-[15px] font-normal text-[#5A6475]">/100</span>
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>
        </div>

        {/* Live Interactive Parser Preview Card */}
        <div className="min-w-0 lg:col-span-5">
          <div className="rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-5 shadow-[0_20px_44px_-22px_rgba(18,52,120,0.14)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold text-[#0B1220]">
                Coba Catat Transaksi Cepat
              </h2>
              {srcMeta && (
                <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${srcMeta.badgeClass}`}>
                  {srcMeta.label}
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px] text-[#5A6475]">
              Ketik transaksi harian untuk melihat pemisahan kas usaha dan pengeluaran pribadi.
            </p>

            <form onSubmit={handleTestParse} className="mt-4 space-y-3">
              <div>
                <label htmlFor="landing-sample-input" className="text-[12px] font-medium text-[#0B1220]">
                  Kalimat Transaksi
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="landing-sample-input"
                    type="text"
                    value={sampleText}
                    onChange={(e) => setSampleText(e.target.value)}
                    placeholder="Contoh: Jual katering 1.2jt"
                    className="h-11 w-full min-w-0 flex-1 rounded-[14px] border border-[#7C8799] bg-[#FCFCFE] px-3.5 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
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
                    onClick={() => {
                      setSampleText(item);
                      handleTestParse(null, item);
                    }}
                    className="inline-flex min-h-[38px] items-center rounded-full bg-[#EEF2F8] px-3 py-1.5 text-left text-[12px] font-medium text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3]"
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
              <div className="mt-4 rounded-[16px] bg-[#EEF2F8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {txMeta && (
                    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${txMeta.badgeClass}`}>
                      {txMeta.label}
                    </span>
                  )}
                  <span className="text-[18px] font-semibold tabular-nums text-[#0B1220]">
                    {formatIdr(parseResult.amount)}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                  <div>
                    <dt className="text-[#5A6475]">Kategori</dt>
                    <dd className="font-medium text-[#0B1220]">{parseResult.category}</dd>
                  </div>
                  <div>
                    <dt className="text-[#5A6475]">Status Pemeriksaan</dt>
                    <dd className={`font-medium ${parseResult.is_flagged ? 'text-[#C5221F]' : 'text-[#176B39]'}`}>
                      {parseResult.is_flagged ? 'Perlu Konfirmasi Anda' : 'Kas Usaha Bersih'}
                    </dd>
                  </div>
                </dl>
                {parseResult.flag_reason && (
                  <p className="mt-2.5 rounded-[10px] bg-[#FFFFFF] px-3 py-2 text-[12px] text-[#5A6475]">
                    Catatan: {parseResult.flag_reason}
                  </p>
                )}
                <details className="mt-2.5 text-[12px] text-[#5A6475]">
                  <summary className="inline-flex items-center font-medium text-[#5A6475] hover:text-[#0B1220]">
                    Detail Teknis
                  </summary>
                  <p className="mt-1 rounded-[10px] bg-[#FFFFFF] px-3 py-1.5 tabular-nums text-[#5A6475]">
                    Sumber: {parseResult.source} | Latensi: {parseResult.latency_ms ?? 0} ms
                  </p>
                </details>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive 4-Step How SiagaKur Works */}
      <section id="cara-kerja" className="mt-20 border-t border-[#0B1220]/8 pt-14">
        <ScrollFadeUp className="max-w-2xl">
          <h2 className="text-[26px] font-medium tracking-[-0.02em] text-[#0B1220] sm:text-[32px]">
            Cara Kerja SiagaKur dalam 4 Tahap Terverifikasi
          </h2>
          <p className="mt-2 text-[15px] text-[#5A6475]">
            Klik setiap tahapan untuk memeriksa bagaimana data mengalir dari buku kas UMKM hingga meja analis KUR perbankan.
          </p>
        </ScrollFadeUp>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <ScrollFadeUp delay={0.06} className="lg:col-span-5">
            <div className="relative pl-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-[5px] top-4 w-[2px] rounded-full bg-[#0B1220]/10"
              >
                <div
                  className="h-full w-full origin-top rounded-full bg-[#1257E3] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
                            ? 'border-[#1257E3] bg-[#1257E3]'
                            : 'border-[#0B1220]/25 bg-[#FCFCFE]'
                        }`}
                      />
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveStepIdx(idx)}
                        className={`flex min-h-[72px] w-full items-start gap-3.5 rounded-[18px] border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#1257E3] bg-[#DCEBFD]/55 shadow-sm'
                            : 'border-[#0B1220]/8 bg-[#FFFFFF] hover:border-[#0B1220]/20 hover:bg-[#EEF2F8]/60'
                        }`}
                      >
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[13px] font-semibold tabular-nums ${
                            selected
                              ? 'bg-[#1257E3] text-[#FFFFFF]'
                              : 'bg-[#EEF2F8] text-[#0B1220]'
                          }`}
                        >
                          {step.num}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[15px] font-semibold text-[#0B1220]">
                            {step.title}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-[#5A6475]">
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
              className="rounded-[24px] border border-[#0B1220]/8 bg-[#FFFFFF] p-6 sm:p-8"
            >
              <span className="inline-flex h-7 items-center rounded-full bg-[#DCEBFD] px-3 text-[12px] font-semibold text-[#1257E3]">
                Tahap {activeStep.num}
              </span>
              <h3 className="mt-3 text-[22px] font-medium tracking-[-0.02em] text-[#0B1220] sm:text-[25px]">
                {activeStep.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.65] text-[#5A6475]">
                {activeStep.detail}
              </p>

              <ul className="mt-5 space-y-2.5">
                {activeStep.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2.5 rounded-[14px] bg-[#FCFCFE] px-4 py-3 text-[14px] text-[#0B1220] ring-1 ring-[#0B1220]/6"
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
                  className="clearday-btn-primary inline-flex h-11 items-center rounded-full px-6 text-[14px] font-medium"
                >
                  {user ? activeStep.ctaLabel : 'Masuk untuk Mencoba Tahap Ini'}
                </AppLink>
              </div>
            </div>
          </ScrollFadeUp>
        </div>
      </section>

      {/* UMKM Workspace Capabilities Overview */}
      <section className="mt-20 border-t border-[#0B1220]/8 pt-14">
        <ScrollFadeUp className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h2 className="text-[26px] font-medium tracking-[-0.02em] text-[#0B1220] sm:text-[32px]">
              Semua yang Dibutuhkan UMKM untuk Siap KUR
            </h2>
            <p className="mt-2 text-[15px] text-[#5A6475]">
              Satu ruang kerja terpadu untuk merapikan pembukuan harian, memisahkan kas pribadi, dan menyiapkan berkas pengajuan KUR.
            </p>
          </div>
          <AppLink
            to="/masuk"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-[#0B1220] px-5 text-[14px] font-medium text-[#FFFFFF] hover:bg-[#1B2740]"
          >
            Masuk ke Workspace
          </AppLink>
        </ScrollFadeUp>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {UMKM_CAPABILITIES.map((card, idx) => (
            <ScrollFadeUp key={card.id} delay={idx * 0.06} className="h-full">
              <article
                onMouseMove={handleSpotlightMove}
                className={`clearday-spotlight-card flex h-full flex-col justify-between rounded-[20px] border p-6 ${
                  card.recommended
                    ? 'clearday-sheen-surface border-[#1257E3]/30 shadow-[0_14px_32px_-20px_rgba(18,87,227,0.22)]'
                    : 'border-[#0B1220]/8 bg-[#FFFFFF]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-[#0B1220]">
                      {card.title}
                    </h3>
                    {card.recommended && (
                      <span className="inline-flex h-6 items-center rounded-full bg-[#DCEBFD] px-2.5 text-[11px] font-semibold text-[#1257E3]">
                        Mulai Cepat
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.6] text-[#5A6475]">{card.focus}</p>
                </div>
                <div className="mt-5">
                  <AppLink
                    to={card.to}
                    className={
                      card.recommended
                        ? 'clearday-btn-primary inline-flex min-h-[42px] items-center rounded-full px-5 text-[13px] font-medium'
                        : 'inline-flex min-h-[42px] items-center rounded-full bg-[#EEF2F8] px-5 text-[13px] font-medium text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3]'
                    }
                  >
                    {card.ctaLabel}
                  </AppLink>
                </div>
              </article>
            </ScrollFadeUp>
          ))}
        </div>
      </section>
    </main>
  );
}
