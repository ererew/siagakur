import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { annotate } from 'rough-notation';
import { formatIdr, formatIdrParts } from '../utils/formatters.js';

const NAV_LINKS = [
  { href: '#panel-pembukuan', label: 'Pembukuan' },
  { href: '#panel-hitl', label: 'Audit HITL' },
  { href: '#panel-simulasi', label: 'Simulasi KUR' },
  { href: '#bank-dossier-section', label: 'Dossier' },
];

const SEED_BUSINESS_NAMES = new Set([
  'Dapur Katering Ibu Sari',
  'Toko Sembako Berkah Jaya',
]);

const TENOR_OPTIONS = [6, 12, 18, 24, 36, 48, 60];

function CleardayFigure({ value, toneClass = 'text-[#0B1220]' }) {
  const parts = formatIdrParts(value);
  return (
    <span className={`inline-flex items-start font-semibold tracking-[-0.03em] tabular-nums ${toneClass}`}>
      {parts.sign && <span className="mr-0.5 text-[24px] leading-[1.1] sm:text-[26px]">{parts.sign}</span>}
      <span className="mr-1 mt-0.5 text-[14px] font-semibold leading-none">{parts.currency}</span>
      <span className="text-[24px] leading-[1.1] sm:text-[26px]">{parts.amount}</span>
    </span>
  );
}

export default function WorkspaceHeader({
  health,
  profile,
  evaluation,
  profiles = [],
  activeUmkmId = 1,
  creatingProfile = false,
  onSelectProfile,
  onCreateProfile,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [sector, setSector] = useState('');
  const [targetPlafon, setTargetPlafon] = useState('20000000');
  const [targetTenor, setTargetTenor] = useState('24');

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('#panel-pembukuan');
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const newProfileBtnRef = useRef(null);
  const businessNameInputRef = useRef(null);
  const accentRef = useRef(null);
  const metricsListRef = useRef(null);
  const hasAnimatedMetricsRef = useRef(false);
  const { scrollYProgress } = useScroll();
  const scrollRailScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const isApiOk = health?.status === 'ok' && health?.db === 'connected';
  const aiMode = health?.groq_configured ? 'GROQ' : 'RULE_FALLBACK';
  const isSeedProfile = Boolean(profile && SEED_BUSINESS_NAMES.has(profile.business_name));

  useEffect(() => {
    if (!evaluation || hasAnimatedMetricsRef.current || !metricsListRef.current) return undefined;
    hasAnimatedMetricsRef.current = true;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap-kpi]', {
          y: 12,
          opacity: 0,
          duration: 0.5,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }, metricsListRef);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [evaluation]);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const sectionIds = ['panel-pembukuan', 'panel-hitl', 'panel-simulasi', 'bank-dossier-section'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    const observeTargets = () => {
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
    };

    observeTargets();
    const timer = setTimeout(observeTargets, 400);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [evaluation]);

  useEffect(() => {
    const el = accentRef.current;
    if (!el) return undefined;

    let cancelled = false;
    let annotation = null;
    let resizeTimer = null;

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
        padding: [0, 0, 2, 0],
        animate: shouldAnimate && !prefersReducedMotion,
        animationDuration: 600,
      });
      annotation.show();

      const svgs = document.querySelectorAll('svg.rough-annotation');
      svgs.forEach((svg) => svg.setAttribute('aria-hidden', 'true'));
    };

    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => mountAnnotation(false), 120);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => mountAnnotation(true));
    } else {
      mountAnnotation(true);
    }

    window.addEventListener('resize', handleResize);

    return () => {
      cancelled = true;
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      annotation?.remove();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!createOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => {
      businessNameInputRef.current?.focus();
    }, 30);

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setCreateOpen(false);
        setFormError('');
        newProfileBtnRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [createOpen]);

  function handleOpenCreateModal() {
    setFormError('');
    setBusinessName('');
    setOwnerName('');
    setSector('');
    setTargetPlafon('20000000');
    setTargetTenor('24');
    setCreateOpen(true);
  }

  function handleCloseCreateModal() {
    setCreateOpen(false);
    setFormError('');
    newProfileBtnRef.current?.focus();
  }

  async function handleSubmitNewProfile(event) {
    event.preventDefault();
    setFormError('');

    const trimmedBusiness = businessName.trim();
    const trimmedOwner = ownerName.trim();
    const trimmedSector = sector.trim();
    const parsedPlafon = Number(targetPlafon);
    const parsedTenor = Number.parseInt(targetTenor, 10);

    if (!trimmedBusiness || !trimmedOwner || !trimmedSector) {
      setFormError('Nama usaha, nama pemilik, dan sektor usaha wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedPlafon) || parsedPlafon <= 0) {
      setFormError('Target plafon KUR harus lebih besar dari Rp 0.');
      return;
    }

    try {
      await onCreateProfile?.({
        business_name: trimmedBusiness,
        owner_name: trimmedOwner,
        sector: trimmedSector,
        target_plafon: parsedPlafon,
        target_tenor: parsedTenor,
      });
      setCreateOpen(false);
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan profil UMKM baru.');
    }
  }

  const metrics = [
    {
      label: 'Total Omzet Tercatat',
      value: evaluation?.total_income,
      note: evaluation ? `${evaluation.months_recorded} bulan pembukuan` : 'Memuat data SQL',
      toneClass: 'text-[#0B1220]',
    },
    {
      label: 'Beban Operasional Usaha',
      value: evaluation?.total_expense,
      note: 'Terpisah dari prive pribadi',
      toneClass: 'text-[#0B1220]',
    },
    {
      label: 'Total Prive Teridentifikasi',
      value: evaluation?.total_prive,
      note:
        evaluation && Number(evaluation.unreviewed_flagged_count) > 0
          ? `${evaluation.unreviewed_flagged_count} item perlu ditinjau`
          : 'Seluruh item telah ditinjau',
      toneClass:
        evaluation && Number(evaluation.unreviewed_flagged_count) > 0
          ? 'text-[#C5221F]'
          : 'text-[#0B1220]',
    },
    {
      label: 'Rata-rata Laba Bersih / Bulan',
      value: evaluation?.monthly_net_profit,
      note: 'Basis kalkulasi DSR KUR',
      toneClass: 'text-[#1257E3]',
    },
  ];

  return (
    <header className="no-print">
      {/* Scroll progress rail (Wayfarer rail grammar in Clearday cobalt) */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollRailScale }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-[#1257E3]"
      />

      <a
        href="#main-workspace"
        className="clearday-float-shadow sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-full focus:bg-[#FFFFFF] focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0B1220]"
      >
        Langsung ke area kerja
      </a>

      {/* Floating Glass Header Pill (Clearday) */}
      <div className="fixed inset-x-0 top-2 z-40 px-2 md:top-3.5 md:px-6">
        <div
          className={`clearday-header-pill clearday-ease mx-auto flex h-[60px] max-w-[1120px] items-center justify-between rounded-full pl-4 pr-2 transition-all duration-300 md:h-16 md:pl-6 ${
            isScrolled
              ? 'bg-[#FFFFFF]/92 shadow-[0_18px_40px_-16px_rgba(18,52,120,0.16)]'
              : ''
          }`}
        >
          <a
            href="#top-dashboard"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full pr-2"
          >
            <span aria-hidden="true" className="clearday-ring-mark inline-block h-6 w-6 shrink-0 rounded-full" />
            <span
              className="text-[21px] font-semibold tracking-[-0.02em] text-[#0B1220] md:text-[23px]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SiagaKur
            </span>
          </a>

          <nav aria-label="Navigasi panel kerja" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setActiveSection(item.href)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`clearday-ease relative inline-flex min-h-[44px] items-center rounded-full px-4 text-[15px] font-medium transition-colors duration-200 ${
                    isActive ? 'text-[#1257E3]' : 'text-[#0B1220] hover:bg-[#EEF2F8]/70'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="header-nav-active"
                      aria-hidden="true"
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 rounded-full bg-[#DCEBFD]/80"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center lg:flex">
            <a
              href="#panel-hitl"
              className="clearday-ease inline-flex min-h-[44px] items-center rounded-full bg-[#0B1220] px-5 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1B2740]"
            >
              Gerbang HITL
            </a>
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-sheet"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-11 items-center gap-2.5 rounded-full bg-[#0B1220] pl-2 pr-4 text-[15px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1B2740] lg:hidden"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFFFF] text-[#0B1220]"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
                <path d="M4 6h12M4 10h12M4 14h12" />
              </svg>
            </span>
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Clearday Phone Menu Sheet */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="mobile-nav-sheet"
            id="mobile-nav-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi SiagaKur"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 bg-[#0B1220]/48 lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setMenuOpen(false);
                menuBtnRef.current?.focus();
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="clearday-float-shadow flex h-full w-full flex-col justify-between gap-6 overflow-y-auto bg-[#FCFCFE] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:px-12"
            >
            <div>
              <div className="flex h-[60px] items-center justify-between">
                <div className="inline-flex items-center gap-2.5">
                  <span aria-hidden="true" className="clearday-ring-mark inline-block h-6 w-6 rounded-full" />
                  <span
                    className="text-[22px] font-semibold tracking-[-0.02em] text-[#0B1220]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    SiagaKur
                  </span>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    menuBtnRef.current?.focus();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[#0B1220]/16 bg-[#FFFFFF] px-5 text-[15px] font-medium text-[#0B1220] hover:bg-[#EEF2F8]"
                >
                  Tutup
                </button>
              </div>

              <nav aria-label="Menu mobile" className="mt-6 divide-y divide-[#0B1220]/8">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[56px] items-center justify-between px-2 text-[20px] font-medium text-[#0B1220] hover:bg-[#EEF2F8]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    <span>{item.label}</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5 text-[#1257E3]"
                    >
                      <path d="M5 10h10M11 6l4 4-4 4" />
                    </svg>
                  </a>
                ))}
              </nav>
            </div>

            <a
              href="#panel-hitl"
              onClick={() => setMenuOpen(false)}
              className="clearday-btn-primary inline-flex h-12 w-full items-center justify-between rounded-full pl-6 pr-2 text-[15px] font-medium"
            >
              <span>Buka Audit dan Persetujuan KUR</span>
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF] text-[#1257E3]"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                  <path d="M5 10h10M11 6l4 4-4 4" />
                </svg>
              </span>
            </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dashboard Identity & SQL Metric Cards */}
      <div id="top-dashboard" className="mx-auto max-w-[1200px] px-5 pt-24 md:px-8 md:pt-28">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#0B1220] md:text-[36px]">
              Pembukuan dan Simulasi{' '}
              <span ref={accentRef} className="inline-block whitespace-nowrap text-[#1257E3]">
                KUR UMKM
              </span>
            </h1>
            <p className="mt-1.5 text-[15px] text-[#5A6475]">
              Workspace pencatatan kas harian, audit Human-in-the-Loop, dan kalkulasi KUR deterministik PostgreSQL.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ${
                isApiOk
                  ? 'bg-[#DFF5E4] text-[#176B39]'
                  : 'bg-[#FDE7E5] text-[#C5221F]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${isApiOk ? 'bg-[#176B39]' : 'bg-[#C5221F]'}`}
              />
              {isApiOk ? 'Server dan Database Terhubung' : 'Koneksi Server Terputus'}
            </span>

            <span
              className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-medium ${
                aiMode === 'GROQ'
                  ? 'bg-[#DFF5E4] text-[#176B39]'
                  : 'bg-[#EEF2F8] text-[#5A6475]'
              }`}
            >
              Parser: {aiMode}
            </span>
          </div>
        </div>

        {/* UMKM Profile Context & Switcher Bar */}
        <section
          aria-label="Konteks profil UMKM aktif"
          className="mt-5 flex flex-col gap-4 rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium ${
                  isSeedProfile
                    ? 'bg-[#DCEBFD] text-[#1257E3]'
                    : 'bg-[#DFF5E4] text-[#176B39]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSeedProfile ? 'bg-[#1257E3]' : 'bg-[#176B39]'
                  }`}
                />
                {isSeedProfile ? 'Profil Contoh Aktif' : 'Profil Usaha Anda'}
              </span>
              {profile?.sector && (
                <span className="inline-flex h-7 items-center rounded-full bg-[#EEF2F8] px-3 text-[12px] font-medium text-[#5A6475]">
                  {profile.sector}
                </span>
              )}
            </div>

            <p className="mt-2 truncate text-[18px] font-semibold tracking-[-0.015em] text-[#0B1220]">
              {profile?.business_name || 'Memuat profil usaha...'}
            </p>
            <p className="mt-0.5 text-[13px] text-[#5A6475]">
              {profile
                ? `Pemilik: ${profile.owner_name} | Target Plafon: ${formatIdr(profile.target_plafon)} (${profile.target_tenor} bulan)`
                : 'Pilih profil contoh atau buat profil usaha baru untuk memulai pembukuan.'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:shrink-0">
            <div className="min-w-0">
              <label htmlFor="umkm-profile-select" className="sr-only">
                Pilih Profil UMKM
              </label>
              <select
                id="umkm-profile-select"
                value={String(activeUmkmId)}
                onChange={(e) => onSelectProfile?.(Number(e.target.value))}
                disabled={profiles.length === 0}
                className="h-11 w-full min-w-0 rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#0B1220] hover:border-[#0B1220] focus:border-2 focus:border-[#1257E3] sm:w-auto sm:min-w-[240px]"
              >
                {profiles.length === 0 ? (
                  <option value={String(activeUmkmId)}>
                    {profile?.business_name || 'Memuat daftar profil...'}
                  </option>
                ) : (
                  profiles.map((item) => (
                    <option key={item.id} value={String(item.id)}>
                      {item.business_name}
                      {SEED_BUSINESS_NAMES.has(item.business_name) ? ' (Contoh)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <button
              ref={newProfileBtnRef}
              type="button"
              onClick={handleOpenCreateModal}
              className="clearday-ease inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#EEF2F8] px-5 text-[14px] font-medium text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3] sm:w-auto"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                className="h-4 w-4"
              >
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              <span>Profil Usaha Baru</span>
            </button>
          </div>
        </section>

        <dl
          ref={metricsListRef}
          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
        >
          {metrics.map((item) => (
            <div
              key={item.label}
              data-gsap-kpi
              className="wayfarer-lift-card min-w-0 rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5"
            >
              <dt className="text-[14px] font-medium text-[#5A6475]">{item.label}</dt>
              <dd className="mt-2">
                {evaluation ? (
                  <CleardayFigure value={item.value} toneClass={item.toneClass} />
                ) : (
                  <span className="text-[24px] font-semibold text-[#5A6475]">-</span>
                )}
              </dd>
              <dd className="mt-1.5 text-[13px] text-[#5A6475]">{item.note}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* New UMKM Profile Modal Dialog */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            key="new-profile-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-profile-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseCreateModal();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/45 px-4 py-6 backdrop-blur-sm"
          >
            <motion.div
              key="new-profile-modal-card"
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="clearday-float-shadow w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-6 sm:p-7"
              style={{ maxHeight: 'calc(100vh - 2rem)' }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex h-6 items-center rounded-full bg-[#DCEBFD] px-3 text-[12px] font-medium text-[#1257E3]">
                    Tambah Profil UMKM
                  </span>
                  <h2
                    id="new-profile-modal-title"
                    className="mt-2 text-[22px] font-medium tracking-[-0.02em] text-[#0B1220]"
                  >
                    Buat Profil Usaha Baru
                  </h2>
                  <p className="mt-1 text-[14px] text-[#5A6475]">
                    Mulai pembukuan terpisah dan simulasi KUR untuk usaha Anda sendiri.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseCreateModal}
                  aria-label="Tutup form profil baru"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#EEF2F8] text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3]"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    className="h-4 w-4"
                  >
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmitNewProfile} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="new-business-name" className="text-[13px] font-medium text-[#0B1220]">
                    Nama Usaha
                  </label>
                  <input
                    ref={businessNameInputRef}
                    id="new-business-name"
                    type="text"
                    required
                    maxLength={150}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Contoh: Warung Kopi Nusantara"
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] placeholder:text-[#5A6475] hover:border-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="new-owner-name" className="text-[13px] font-medium text-[#0B1220]">
                      Nama Pemilik
                    </label>
                    <input
                      id="new-owner-name"
                      type="text"
                      required
                      maxLength={120}
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Contoh: Bapak Andi Pratama"
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] placeholder:text-[#5A6475] hover:border-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                    />
                  </div>

                  <div>
                    <label htmlFor="new-business-sector" className="text-[13px] font-medium text-[#0B1220]">
                      Sektor Usaha
                    </label>
                    <input
                      id="new-business-sector"
                      type="text"
                      required
                      maxLength={100}
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      placeholder="Contoh: Kuliner & Minuman"
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] placeholder:text-[#5A6475] hover:border-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="new-target-plafon" className="text-[13px] font-medium text-[#0B1220]">
                      Target Plafon KUR (Rp)
                    </label>
                    <input
                      id="new-target-plafon"
                      type="number"
                      min="1000000"
                      max="500000000"
                      step="1"
                      required
                      value={targetPlafon}
                      onChange={(e) => setTargetPlafon(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] font-medium tabular-nums text-[#0B1220] hover:border-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                    />
                  </div>

                  <div>
                    <label htmlFor="new-target-tenor" className="text-[13px] font-medium text-[#0B1220]">
                      Tenor Rencana (Bulan)
                    </label>
                    <select
                      id="new-target-tenor"
                      value={targetTenor}
                      onChange={(e) => setTargetTenor(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] font-medium text-[#0B1220] hover:border-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                    >
                      {TENOR_OPTIONS.map((months) => (
                        <option key={months} value={String(months)}>
                          {months} Bulan
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-[14px] bg-[#FDE7E5] px-4 py-3 text-[13px] font-medium text-[#C5221F]"
                  >
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-end">
                  <button
                    type="button"
                    onClick={handleCloseCreateModal}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#EEF2F8] px-5 text-[14px] font-medium text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={creatingProfile}
                    className="clearday-btn-primary inline-flex h-12 items-center justify-center gap-3 rounded-full pl-6 pr-2 text-[14px] font-medium"
                  >
                    <span>{creatingProfile ? 'Menyimpan...' : 'Simpan & Aktifkan Profil'}</span>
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
                        className="h-4 w-4"
                      >
                        <path d="M5 10h10M11 6l4 4-4 4" />
                      </svg>
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
