import {
  READINESS_GRADE_META,
  formatIdr,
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

  const scoreBarColor =
    score >= 80
      ? 'bg-[#0F5132]'
      : score >= 65
        ? 'bg-[#0F5132]'
        : score >= 50
          ? 'bg-[#B45309]'
          : 'bg-[#B91C1C]';

  return (
    <section
      id="panel-simulasi"
      aria-labelledby="heading-simulasi"
      className="no-print rounded-lg border border-[#DDD7CC] bg-[#FFFFFF] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="heading-simulasi" className="text-lg font-bold text-[#18221F]">
            Simulasi dan Skor Kesiapan KUR
          </h2>
          <p className="mt-1 text-xs text-[#4A5550]">
            Dihitung deterministik oleh fungsi SQL PostgreSQL (bunga efektif {evaluation?.annual_interest_rate ?? '6.00'}% per tahun).
          </p>
        </div>
        <span className={`inline-flex rounded-sm px-2.5 py-1 text-xs font-semibold ${gradeMeta.badgeClass}`}>
          {gradeMeta.label}
        </span>
      </div>

      {/* Focal Point: Skor 0-100 & DSR */}
      <div className="mt-4 rounded-md bg-[#F7F5F0] p-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#4A5550]">Skor Kesiapan KUR</p>
            <p className="mt-1 font-mono text-4xl font-bold tracking-tight text-[#18221F] tabular-nums">
              {score}
              <span className="text-lg font-medium text-[#4A5550]">/100</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-[#4A5550]">Debt Service Ratio (DSR)</p>
            <p
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                isDsrSafe ? 'text-[#0B3D26]' : 'text-[#B91C1C]'
              }`}
            >
              {formatPercent(dsr)}
            </p>
            <p className="text-xs text-[#4A5550]">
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
          className="mt-3 h-3 w-full overflow-hidden rounded-sm bg-[#DDD7CC]"
        >
          <div
            className={`h-full transition-all ${scoreBarColor}`}
            style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
          />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#DDD7CC] pt-3 text-xs">
          <div>
            <dt className="text-[#4A5550]">Angsuran / Bulan</dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-[#18221F] tabular-nums">
              {formatIdr(evaluation?.monthly_installment)}
            </dd>
          </div>
          <div>
            <dt className="text-[#4A5550]">Margin Usaha / Rasio Prive</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-[#18221F] tabular-nums">
              {formatPercent(evaluation?.profit_margin_percent, 1)} / {formatPercent(evaluation?.prive_ratio_percent, 1)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Rekomendasi Aman SQL */}
      <div className="mt-4 rounded-md border border-[#0F5132]/30 bg-[#E7F3EC] p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0B3D26]">Rekomendasi Plafon dan Tenor Aman SQL</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#0B3D26] tabular-nums">
              {formatIdr(evaluation?.recommended_plafon)} | Tenor {evaluation?.recommended_tenor ?? 24} Bulan
            </p>
          </div>
          <button
            type="button"
            disabled={simulating || !evaluation}
            onClick={() =>
              onChangeSimulation(
                Number(evaluation.recommended_plafon || simPlafon),
                Number(evaluation.recommended_tenor || simTenor)
              )
            }
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-[#0F5132] px-3 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
          >
            Terapkan Rekomendasi
          </button>
        </div>
      </div>

      {/* Kontrol Simulasi Real-Time */}
      <div className="mt-5 space-y-4 border-t border-[#DDD7CC] pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#18221F]">Simulator Plafon dan Tenor</h3>
          {simulating && (
            <span className="text-xs font-medium text-[#4A5550]">Menghitung SQL...</span>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="sim-plafon-range" className="text-xs font-semibold text-[#18221F]">
              Target Plafon Pengajuan
            </label>
            <span className="font-mono text-sm font-bold text-[#18221F] tabular-nums">
              {formatIdr(simPlafon)}
            </span>
          </div>
          <input
            id="sim-plafon-range"
            type="range"
            min={5000000}
            max={100000000}
            step={1000000}
            value={simPlafon}
            onChange={(e) => onChangeSimulation(Number(e.target.value), simTenor)}
            className="mt-2 h-2 w-full accent-[#0F5132]"
          />
          <div className="mt-1 flex justify-between font-mono text-[11px] text-[#4A5550]">
            <span>Rp 5 jt</span>
            <span>Rp 50 jt</span>
            <span>Rp 100 jt</span>
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#18221F]">Pilih Tenor Angsuran</span>
          <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Pilihan tenor KUR">
            {TENOR_CHOICES.map((tenor) => {
              const selected = Number(simTenor) === tenor;
              return (
                <button
                  key={tenor}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeSimulation(simPlafon, tenor)}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#18221F] text-[#FFFFFF]'
                      : 'border border-[#8C857B] bg-[#FFFFFF] text-[#18221F] hover:bg-[#F2EFE9]'
                  }`}
                >
                  {tenor} Bulan
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
