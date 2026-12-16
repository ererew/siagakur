import { formatIdr } from '../utils/formatters.js';

export default function WorkspaceHeader({ health, profile, evaluation }) {
  const isApiOk = health?.status === 'ok' && health?.db === 'connected';
  const aiMode = health?.groq_configured ? 'GROQ' : 'RULE_FALLBACK';

  const metrics = [
    {
      label: 'Total Omzet Tercatat',
      value: evaluation ? formatIdr(evaluation.total_income) : '-',
      note: evaluation ? `${evaluation.months_recorded} bulan pembukuan` : 'Memuat data SQL',
      tone: 'text-[#0B3D26]',
    },
    {
      label: 'Beban Operasional Usaha',
      value: evaluation ? formatIdr(evaluation.total_expense) : '-',
      note: 'Terpisah dari prive pribadi',
      tone: 'text-[#18221F]',
    },
    {
      label: 'Total Prive Teridentifikasi',
      value: evaluation ? formatIdr(evaluation.total_prive) : '-',
      note:
        evaluation && Number(evaluation.unreviewed_flagged_count) > 0
          ? `${evaluation.unreviewed_flagged_count} item perlu ditinjau`
          : 'Seluruh item telah ditinjau',
      tone:
        evaluation && Number(evaluation.unreviewed_flagged_count) > 0
          ? 'text-[#78350F]'
          : 'text-[#18221F]',
    },
    {
      label: 'Rata-rata Laba Bersih / Bulan',
      value: evaluation ? formatIdr(evaluation.monthly_net_profit) : '-',
      note: 'Basis kalkulasi DSR KUR',
      tone: 'text-[#0F5132]',
    },
  ];

  return (
    <header className="no-print border-b border-[#DDD7CC] bg-[#FFFFFF]">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#0F5132] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#FFFFFF]"
      >
        Langsung ke area kerja utama
      </a>

      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl font-bold tracking-tight text-[#18221F] sm:text-2xl">
                SiagaKur
              </h1>
              <span className="text-sm font-medium text-[#4A5550]">
                {profile ? `${profile.business_name} (${profile.owner_name})` : 'Workspace Audit KUR UMKM'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#4A5550] sm:text-sm">
              {profile
                ? `Sektor: ${profile.sector}. Kalkulasi finansial dieksekusi deterministik oleh PostgreSQL.`
                : 'Pembukuan kas usaha dan audit kesiapan Kredit Usaha Rakyat.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-medium ${
                isApiOk
                  ? 'border border-[#0F5132]/30 bg-[#E7F3EC] text-[#0B3D26]'
                  : 'border border-[#B91C1C]/40 bg-[#FEE2E2] text-[#7F1D1D]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${isApiOk ? 'bg-[#0F5132]' : 'bg-[#B91C1C]'}`}
              />
              {isApiOk ? 'Server dan Database Terhubung' : 'Koneksi Server Terputus'}
            </span>

            <span
              className={`inline-flex items-center rounded-sm px-2.5 py-1.5 font-mono font-medium ${
                aiMode === 'GROQ'
                  ? 'border border-[#0F5132]/30 bg-[#E7F3EC] text-[#0B3D26]'
                  : 'border border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]'
              }`}
            >
              Parser: {aiMode}
            </span>
          </div>
        </div>

        <nav
          aria-label="Navigasi panel kerja"
          className="mt-4 flex flex-wrap gap-2 border-t border-[#DDD7CC] pt-3"
        >
          <a
            href="#panel-pembukuan"
            className="inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#18221F] transition-colors hover:bg-[#F2EFE9] sm:text-sm"
          >
            Pembukuan Cepat
          </a>
          <a
            href="#panel-hitl"
            className="inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#18221F] transition-colors hover:bg-[#F2EFE9] sm:text-sm"
          >
            Audit Agen dan HITL
          </a>
          <a
            href="#panel-simulasi"
            className="inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#18221F] transition-colors hover:bg-[#F2EFE9] sm:text-sm"
          >
            Simulasi dan Skor KUR
          </a>
          <a
            href="#bank-dossier-section"
            className="inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#18221F] transition-colors hover:bg-[#F2EFE9] sm:text-sm"
          >
            Dossier Siap-Bank
          </a>
        </nav>

        <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-[#DDD7CC] pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((item) => (
            <div key={item.label} className="min-w-0 rounded-md bg-[#F7F5F0] px-3.5 py-2.5">
              <dt className="text-xs font-medium text-[#4A5550]">{item.label}</dt>
              <dd className={`mt-1 font-mono text-base font-semibold tabular-nums sm:text-lg ${item.tone}`}>
                {item.value}
              </dd>
              <dd className="mt-0.5 text-xs text-[#4A5550]">{item.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
