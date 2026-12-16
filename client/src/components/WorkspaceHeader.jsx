import { useEffect, useRef, useState } from 'react';
import { annotate } from 'rough-notation';
import { formatIdrParts } from '../utils/formatters.js';

const NAV_LINKS = [
  { href: '#panel-pembukuan', label: 'Pembukuan' },
  { href: '#panel-hitl', label: 'Audit HITL' },
  { href: '#panel-simulasi', label: 'Simulasi KUR' },
  { href: '#bank-dossier-section', label: 'Dossier' },
];

function splitTwoToneBusinessName(name) {
  const words = String(name || 'Dapur Katering Ibu Sari').trim().split(/\s+/);
  if (words.length <= 2) {
    return { lead: '', accent: words.join(' ') };
  }
  return {
    lead: words.slice(0, -2).join(' '),
    accent: words.slice(-2).join(' '),
  };
}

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

export default function WorkspaceHeader({ health, profile, evaluation }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const accentRef = useRef(null);

  const isApiOk = health?.status === 'ok' && health?.db === 'connected';
  const aiMode = health?.groq_configured ? 'GROQ' : 'RULE_FALLBACK';
  const titleParts = splitTwoToneBusinessName(profile?.business_name);

  useEffect(() => {
    const el = accentRef.current;
    if (!el || !titleParts.accent) return undefined;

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
  }, [titleParts.accent]);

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
      <a
        href="#main-workspace"
        className="clearday-float-shadow sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-full focus:bg-[#FFFFFF] focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0B1220]"
      >
        Langsung ke area kerja
      </a>

      {/* Floating Glass Header Pill (Clearday) */}
      <div className="fixed inset-x-0 top-2 z-40 px-2 md:top-3.5 md:px-6">
        <div className="clearday-header-pill mx-auto flex h-[60px] max-w-[1120px] items-center justify-between rounded-full pl-4 pr-2 md:h-16 md:pl-6">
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
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="clearday-ease inline-flex min-h-[44px] items-center rounded-full px-4 text-[15px] font-medium text-[#0B1220] transition-colors duration-150 hover:bg-[#EEF2F8]"
              >
                {item.label}
              </a>
            ))}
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
      {menuOpen && (
        <div
          id="mobile-nav-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi SiagaKur"
          className="fixed inset-0 z-50 bg-[#0B1220]/48 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMenuOpen(false);
              menuBtnRef.current?.focus();
            }
          }}
        >
          <div className="clearday-float-shadow flex h-full w-full flex-col justify-between gap-6 overflow-y-auto bg-[#FCFCFE] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:px-12">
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
          </div>
        </div>
      )}

      {/* Dashboard Identity & SQL Metric Cards */}
      <div id="top-dashboard" className="mx-auto max-w-[1200px] px-5 pt-24 md:px-8 md:pt-28">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#0B1220] md:text-[36px]">
              {titleParts.lead ? `${titleParts.lead} ` : ''}
              <span ref={accentRef} className="inline-block whitespace-nowrap text-[#1257E3]">
                {titleParts.accent}
              </span>
            </h1>
            <p className="mt-1.5 text-[15px] text-[#5A6475]">
              {profile
                ? `Pemilik: ${profile.owner_name} | Sektor: ${profile.sector}. Kalkulasi finansial dieksekusi di PostgreSQL.`
                : 'Workspace pembukuan kas usaha dan audit kesiapan KUR UMKM.'}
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

        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {metrics.map((item) => (
            <div
              key={item.label}
              className="min-w-0 rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5"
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
    </header>
  );
}
