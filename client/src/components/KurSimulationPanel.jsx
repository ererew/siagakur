import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import InteractiveTiltCard from './InteractiveTiltCard.jsx';
import ScrollFadeUp from './ScrollFadeUp.jsx';
import {
  READINESS_GRADE_META,
  formatIdr,
  formatIdrParts,
  formatPercent,
} from '../utils/formatters.js';

const TENOR_CHOICES = [12, 18, 24, 36, 48, 60];

export default function KurSimulationPanel({
  evaluation,
  simPlafon,
  simTenor,
  simulating,
  onChangeSimulation,
}) {
  const score = Number(evaluation?.readiness_score ?? 0);
  const dsr = Number(evaluation?.dsr_percent ?? 0);
  const grade = evaluation?.readiness_grade || 'BELUM_SIAP';
  const gradeMeta = READINESS_GRADE_META[grade] || READINESS_GRADE_META.BELUM_SIAP;
  const isDsrSafe = dsr <= 35;
  const scoreBarRef = useRef(null);

  useEffect(() => {
    const bar = scoreBarRef.current;
    if (!bar) return undefined;

    const clampedWidth = `${Math.min(100, Math.max(0, score))}%`;
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

    if (prefersReducedMotion) {
      bar.style.width = clampedWidth;
      return undefined;
    }

    const tween = gsap.to(bar, {
      width: clampedWidth,
      duration: 0.48,
      ease: 'power3.out',
    });

    return () => tween.kill();
  }, [score]);

  const sliderMax = Math.max(
    100000000,
    Number(evaluation?.recommended_plafon || 100000000)
  );
  const sliderMaxLabel = `Rp ${Math.round(sliderMax / 1000000)} jt`;
  const installmentParts = formatIdrParts(evaluation?.monthly_installment);

  return (
    <section
      id="panel-simulasi"
      aria-labelledby="heading-simulasi"
      className="no-print space-y-6"
    >
      {/* Dark Topographic Contour Simulation Card (Glossy Navy + Spotlight + 3D Tilt) */}
      <ScrollFadeUp>
      <InteractiveTiltCard
        maxTilt={3}
        className="clearday-featured-sky siaga-glossy-navy siaga-spotlight-dark rounded-[20px] border border-[#B8C6D8] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="heading-simulasi"
              className="text-[22px] font-bold leading-[1.2] tracking-[0.01em] text-[#FFFFFF]"
            >
              Simulasi dan Skor KUR
            </h2>
            <p className="mt-1 text-[13px] tabular-nums text-[#C8D4E3]">
              Simulasi cicilan bunga KUR {evaluation?.annual_interest_rate ?? '6.00'}% per tahun
            </p>
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={grade}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-medium ${gradeMeta.badgeClass}`}
            >
              {gradeMeta.label}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[14px] font-medium text-[#DBEAFE]">Skor Kesiapan</p>
            <p className="mt-1 inline-flex items-baseline overflow-hidden text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#FFFFFF] tabular-nums sm:text-[40px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={score}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  {score}
                </motion.span>
              </AnimatePresence>
              <span className="ml-1 text-[16px] font-medium text-[#EDF4FF] sm:text-[18px]">/ 100</span>
            </p>
          </div>

          <div className="text-right">
            <p className="text-[14px] font-medium text-[#DBEAFE]">Rasio Cicilan (DSR)</p>
            <p className="mt-1 inline-flex overflow-hidden text-[24px] font-semibold leading-[1.1] tracking-[-0.02em] text-[#FFFFFF] tabular-nums sm:text-[30px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={formatPercent(dsr)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  {formatPercent(dsr)}
                </motion.span>
              </AnimatePresence>
            </p>
            <p className="mt-1 text-[13px] text-[#DBEAFE]">
              {isDsrSafe ? 'Aman (batas <= 35%)' : 'Melebihi batas aman 35%'}
            </p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Skor kesiapan KUR"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#102341]/55"
        >
          <div
            ref={scoreBarRef}
            className="h-full rounded-full bg-gradient-to-r from-[#C8D4E3] to-[#FFFFFF]"
            style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
          />
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[#C8D4E3]/25 pt-4">
          <div>
            <dt className="text-[13px] text-[#C8D4E3]">Angsuran / Bulan</dt>
            <dd className="mt-1 inline-flex items-start overflow-hidden font-semibold text-[#FFFFFF] tabular-nums">
              <span className="mr-0.5 mt-0.5 text-[12px] leading-none">{installmentParts.currency}</span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={installmentParts.amount}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block text-[18px] leading-[1.2]"
                >
                  {installmentParts.amount}
                </motion.span>
              </AnimatePresence>
            </dd>
          </div>
          <div>
            <dt className="text-[13px] text-[#C8D4E3]">Margin / Rasio Prive</dt>
            <dd className="mt-1 text-[16px] font-semibold text-[#FFFFFF] tabular-nums">
              {formatPercent(evaluation?.profit_margin_percent, 1)} / {formatPercent(evaluation?.prive_ratio_percent, 1)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 border-t border-[#C8D4E3]/25 pt-4">
          <p className="text-[13px] text-[#C8D4E3]">Rekomendasi Plafon dan Tenor Aman</p>
          <p className="mt-1 text-[18px] font-semibold text-[#FFFFFF] tabular-nums">
            {formatIdr(evaluation?.recommended_plafon)} | Tenor {evaluation?.recommended_tenor ?? 24} Bulan
          </p>

          <button
            type="button"
            disabled={simulating || !evaluation}
            onClick={() =>
              onChangeSimulation(
                Number(evaluation.recommended_plafon || simPlafon),
                Number(evaluation.recommended_tenor || simTenor)
              )
            }
            className="focus-on-dark nera-btn-hero-white group mt-4 h-12 w-full justify-between pl-6 pr-2 text-[15px] disabled:opacity-60"
          >
            <span>Terapkan Rekomendasi</span>
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1E3E72] text-[#FFFFFF]"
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
      </InteractiveTiltCard>
      </ScrollFadeUp>

      {/* Panel Simulator Plafon & Tenor (Glossy Card without tilt for steady slider dragging) */}
      <ScrollFadeUp delay={0.08}>
      <div className="siaga-glossy-card siaga-spotlight relative overflow-hidden rounded-[20px] p-6 sm:p-8">
        {simulating && (
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-[#EEF4FB]">
            <div className="clearday-progress-bar h-full w-1/3 rounded-full bg-[#1E3E72]" />
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold tracking-[0.01em] text-[#102341]">
            Simulator Plafon dan Tenor
          </h3>
          {simulating && (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1E3E72]">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5 animate-spin">
                <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
                <path d="M17 10a7 7 0 0 0-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>Menghitung simulasi...</span>
            </span>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="sim-plafon-range" className="text-[14px] font-medium text-[#102341]">
              Target Plafon Pengajuan
            </label>
            <span className="text-[15px] font-bold text-[#1E3E72] tabular-nums">
              {formatIdr(simPlafon)}
            </span>
          </div>
          <input
            id="sim-plafon-range"
            type="range"
            min={5000000}
            max={sliderMax}
            step={1000000}
            value={Math.min(simPlafon, sliderMax)}
            onChange={(e) => onChangeSimulation(Number(e.target.value), simTenor)}
            className="mt-3 h-2 w-full accent-[#1E3E72]"
          />
          <div className="mt-1.5 flex justify-between text-[12px] text-[#4F6482] tabular-nums">
            <span>Rp 5 jt</span>
            <span>Rp 50 jt</span>
            <span>{sliderMaxLabel}</span>
          </div>
        </div>

        <div className="mt-6">
          <span className="block text-[14px] font-medium text-[#102341]">Pilih Tenor Angsuran</span>
          <div
            role="group"
            aria-label="Pilihan tenor KUR"
            className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-[14px] bg-[#EEF4FB] p-1.5 ring-1 ring-[#CFDEEE]"
          >
            {TENOR_CHOICES.map((tenor) => {
              const selected = Number(simTenor) === tenor;
              return (
                <button
                  key={tenor}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeSimulation(simPlafon, tenor)}
                  className={`clearday-ease relative inline-flex min-h-[42px] items-center justify-center rounded-[10px] px-2 text-[13px] font-bold tabular-nums transition-colors duration-150 ${
                    selected
                      ? 'text-[#FFFFFF]'
                      : 'text-[#4F6482] hover:bg-[#E4EEF8] hover:text-[#102341]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="tenor-active-pill"
                      aria-hidden="true"
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 rounded-[10px] bg-[#1E3E72] shadow-[0_6px_14px_-6px_rgba(16,35,65,0.35)]"
                    />
                  )}
                  <span className="relative z-10">{tenor} Bulan</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </ScrollFadeUp>
    </section>
  );
}
