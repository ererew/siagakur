import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getPembinaActivities,
  getPembinaAggregate,
  getPembinaPriorities,
} from '../api/client.js';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AppLink } from '../lib/router.js';
import {
  ACTION_TYPE_LABELS,
  PRIORITY_META,
  READINESS_GRADE_META,
  ROLE_META,
  formatDateId,
  formatIdr,
  formatPercent,
  formatRelativeTimeId,
} from '../utils/formatters.js';

function getActiveView(pathname) {
  if (pathname === '/pembina/prioritas') return 'PRIORITAS';
  if (pathname === '/pembina/aktivitas') return 'AKTIVITAS';
  return 'AGREGAT';
}

export default function PembinaPortalPage({ pathname }) {
  const { user } = useAuth();
  const view = getActiveView(pathname);

  const canViewAggregate =
    user && ['PEMBINA_UMKM', 'BANK_ANALYST', 'SUPER_ADMIN'].includes(user.role);
  const canViewMentorship =
    user && ['PEMBINA_UMKM', 'SUPER_ADMIN'].includes(user.role);

  const [aggregate, setAggregate] = useState(null);
  const [priorities, setPriorities] = useState({ items: [], districts: [] });
  const [activities, setActivities] = useState(null);

  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [selectedUmkm, setSelectedUmkm] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!canViewAggregate) {
      setLoading(false);
      return;
    }
    if ((view === 'PRIORITAS' || view === 'AKTIVITAS') && !canViewMentorship) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      if (view === 'AGREGAT') {
        const data = await getPembinaAggregate();
        setAggregate(data);
      } else if (view === 'PRIORITAS') {
        const [aggData, prioData] = await Promise.all([
          getPembinaAggregate(),
          getPembinaPriorities({ district: districtFilter, grade: gradeFilter }),
        ]);
        setAggregate(aggData);
        setPriorities(prioData);
      } else {
        const actData = await getPembinaActivities();
        setActivities(actData);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat data Portal Pembina UMKM.');
    } finally {
      setLoading(false);
    }
  }, [canViewAggregate, canViewMentorship, view, districtFilter, gradeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedUmkm) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setSelectedUmkm(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUmkm]);

  if (!canViewAggregate || ((view === 'PRIORITAS' || view === 'AKTIVITAS') && !canViewMentorship)) {
    return (
      <main id="main-workspace" className="mx-auto max-w-[960px] px-5 pb-20 pt-28 md:px-8">
        <div className="rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-8 text-center">
          <h1 className="text-[24px] font-medium text-[#0B1220]">
            Akses Khusus Pembina UMKM & Dinas Koperasi
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-[14px] text-[#5A6475]">
            Halaman ini hanya dapat diakses menggunakan akun Pembina UMKM (atau Mitra Bank untuk
            statistik kelayakan wilayah) dan Super Admin.
          </p>
          <AppLink
            to="/masuk"
            className="clearday-btn-primary mt-6 inline-flex h-12 items-center rounded-full px-6 text-[15px] font-medium"
          >
            Masuk Akun
          </AppLink>
        </div>
      </main>
    );
  }

  const maxMonthlyActive = Math.max(
    1,
    ...(aggregate?.monthly_active || []).map((m) => Number(m.active_umkm_count || 0))
  );

  const maxRoleCount = Math.max(
    1,
    ...(activities?.role_distribution_30d || []).map((r) => Number(r.count || 0))
  );

  return (
    <main id="main-workspace" className="mx-auto max-w-[1160px] px-5 pb-20 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#0B1220] md:text-[36px]">
            {view === 'PRIORITAS'
              ? 'Prioritas Pendampingan UMKM Binaan'
              : view === 'AKTIVITAS'
                ? 'Pemantauan Aktivitas Pengguna'
                : 'Persebaran Kelayakan KUR Wilayah'}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#5A6475]">
            {view === 'AKTIVITAS'
              ? 'Pantau aktivitas terbaru pengguna di seluruh portal.'
              : 'Ringkasan kesiapan KUR per wilayah tanpa membuka catatan transaksi individu.'}
          </p>
        </div>

        <nav aria-label="Menu portal pembina" className="flex flex-wrap gap-2">
          <AppLink
            to="/pembina"
            aria-current={view === 'AGREGAT' ? 'page' : undefined}
            className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] font-medium transition-colors ${
              view === 'AGREGAT'
                ? 'bg-[#1257E3] text-[#FFFFFF]'
                : 'bg-[#EEF2F8] text-[#0B1220] hover:bg-[#DCEBFD]'
            }`}
          >
            Persebaran Wilayah
          </AppLink>
          {canViewMentorship && (
            <>
              <AppLink
                to="/pembina/prioritas"
                aria-current={view === 'PRIORITAS' ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] font-medium transition-colors ${
                  view === 'PRIORITAS'
                    ? 'bg-[#1257E3] text-[#FFFFFF]'
                    : 'bg-[#EEF2F8] text-[#0B1220] hover:bg-[#DCEBFD]'
                }`}
              >
                Prioritas Binaan
              </AppLink>
              <AppLink
                to="/pembina/aktivitas"
                aria-current={view === 'AKTIVITAS' ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] font-medium transition-colors ${
                  view === 'AKTIVITAS'
                    ? 'bg-[#1257E3] text-[#FFFFFF]'
                    : 'bg-[#EEF2F8] text-[#0B1220] hover:bg-[#DCEBFD]'
                }`}
              >
                Pemantauan Aktivitas
              </AppLink>
            </>
          )}
        </nav>
      </div>

      {error && (
        <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#FDE7E5] px-4 py-3 text-[14px] font-medium text-[#C5221F]">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex min-h-[40px] items-center rounded-full bg-[#C5221F] px-4 text-[13px] font-medium text-[#FFFFFF]"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {loading ? (
        <div className="mt-8 rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-8 text-[14px] text-[#5A6475]">
          Memuat ringkasan wilayah...
        </div>
      ) : view === 'AGREGAT' && aggregate ? (
        <ScrollFadeUp className="mt-6 space-y-6">
          <div className="rounded-[20px] border border-[#1257E3]/20 bg-[#DCEBFD]/45 p-5">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-[#1257E3]">
              Ringkasan Wilayah
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#0B1220]">
              {aggregate.summary_note}
            </p>
          </div>

          {/* 4 Aggregate KPIs */}
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5">
              <dt className="text-[13px] font-medium text-[#5A6475]">UMKM Terhubung</dt>
              <dd className="mt-2 text-[28px] font-semibold tabular-nums text-[#0B1220]">
                {aggregate.total_umkm}
              </dd>
              <dd className="mt-1 text-[12px] text-[#5A6475]">Seluruh profil terdaftar</dd>
            </div>
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5">
              <dt className="text-[13px] font-medium text-[#5A6475]">Rata-rata Skor Kesiapan</dt>
              <dd className="mt-2 text-[28px] font-semibold tabular-nums text-[#1257E3]">
                {aggregate.avg_score}
                <span className="text-[15px] font-normal text-[#5A6475]">/100</span>
              </dd>
              <dd className="mt-1 text-[12px] text-[#5A6475]">Rata-rata seluruh UMKM binaan</dd>
            </div>
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5">
              <dt className="text-[13px] font-medium text-[#5A6475]">Proporsi Siap KUR</dt>
              <dd className="mt-2 text-[28px] font-semibold tabular-nums text-[#176B39]">
                {aggregate.ready_percent}%
              </dd>
              <dd className="mt-1 text-[12px] text-[#5A6475]">
                {aggregate.ready_count} UMKM dengan skor &gt;= 65
              </dd>
            </div>
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5">
              <dt className="text-[13px] font-medium text-[#5A6475]">Dossier KUR Disetujui</dt>
              <dd className="mt-2 text-[28px] font-semibold tabular-nums text-[#0B1220]">
                {aggregate.approved_dossier_count}
              </dd>
              <dd className="mt-1 text-[12px] text-[#5A6475]">
                {aggregate.consented_bank_count} mengaktifkan izin bank
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* District Score Bar Chart */}
            <section className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-6 lg:col-span-7">
              <h2 className="text-[18px] font-semibold text-[#0B1220]">
                Kecamatan Mana yang Paling Membutuhkan Pendampingan?
              </h2>
              <p className="mt-1 text-[13px] text-[#5A6475]">
                Skor kesiapan KUR rata-rata per kecamatan (skala 0 sampai 100).
              </p>

              {(aggregate.by_district || []).length === 0 ? (
                <p className="mt-6 text-[13px] text-[#5A6475]">Belum ada data kecamatan.</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {aggregate.by_district.map((row) => (
                    <div key={row.district} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[14px]">
                        <span className="font-semibold text-[#0B1220]">{row.district}</span>
                        <span className="tabular-nums text-[#5A6475]">
                          <strong className="text-[#0B1220]">{row.avg_score}</strong>/100 ({row.umkm_count} UMKM)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-[#EEF2F8]">
                        <div
                          className={`h-full rounded-full ${
                            row.avg_score >= 65 ? 'bg-[#1257E3]' : 'bg-[#C5221F]'
                          }`}
                          style={{ width: `${Math.max(5, Math.min(100, row.avg_score))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Monthly Active UMKM Column Chart */}
            <section className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-6 lg:col-span-5">
              <h2 className="text-[18px] font-semibold text-[#0B1220]">
                Berapa UMKM Aktif Mencatat Kas Tiap Bulan?
              </h2>
              <p className="mt-1 text-[13px] text-[#5A6475]">
                Tren keaktifan pembukuan dalam 6 bulan terakhir.
              </p>

              {(aggregate.monthly_active || []).length === 0 ? (
                <p className="mt-6 text-[13px] text-[#5A6475]">Belum ada aktivitas transaksi.</p>
              ) : (
                <div className="mt-6 flex h-44 items-end justify-between gap-2 pt-4">
                  {aggregate.monthly_active.map((m) => {
                    const heightPct = Math.max(
                      16,
                      Math.round((Number(m.active_umkm_count) / maxMonthlyActive) * 100)
                    );
                    return (
                      <div key={m.month_key} className="flex flex-1 flex-col items-center gap-2">
                        <span className="text-[12px] font-semibold tabular-nums text-[#0B1220]">
                          {m.active_umkm_count}
                        </span>
                        <div className="flex h-28 w-full items-end rounded-[10px] bg-[#EEF2F8] p-1">
                          <div
                            className="w-full rounded-[7px] bg-[#1257E3]"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#5A6475]">
                          {String(m.month_label || '').split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </ScrollFadeUp>
      ) : view === 'PRIORITAS' ? (
        /* TAB 2: PRIORITAS PENDAMPINGAN UMKM */
        <div className="mt-6 space-y-6">
          {aggregate && (
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-4 sm:p-5">
                <dt className="text-[13px] text-[#5A6475]">Total UMKM Binaan</dt>
                <dd className="mt-1 text-[26px] font-semibold tabular-nums text-[#0B1220]">
                  {aggregate.total_umkm}
                </dd>
              </div>
              <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-4 sm:p-5">
                <dt className="text-[13px] text-[#5A6475]">Skor Rata-rata</dt>
                <dd className="mt-1 text-[26px] font-semibold tabular-nums text-[#1257E3]">
                  {aggregate.avg_score}/100
                </dd>
              </div>
              <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-4 sm:p-5">
                <dt className="text-[13px] text-[#5A6475]">Persentase Layak KUR</dt>
                <dd className="mt-1 text-[26px] font-semibold tabular-nums text-[#176B39]">
                  {aggregate.ready_percent}%
                </dd>
              </div>
              <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-4 sm:p-5">
                <dt className="text-[13px] text-[#5A6475]">Dossier KUR Terbit</dt>
                <dd className="mt-1 text-[26px] font-semibold tabular-nums text-[#0B1220]">
                  {aggregate.approved_dossier_count}
                </dd>
              </div>
            </dl>
          )}

          {/* Filter Bar */}
          <div className="flex flex-col gap-3 rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-4 sm:flex-row sm:items-center">
            <div>
              <label htmlFor="prio-district" className="sr-only">
                Filter Kecamatan
              </label>
              <select
                id="prio-district"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="h-11 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#0B1220] sm:w-auto"
              >
                <option value="ALL">Semua Kecamatan</option>
                {(priorities.districts || []).map((d) => (
                  <option key={d} value={d}>
                    Kec. {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prio-grade" className="sr-only">
                Filter Status Kelayakan
              </label>
              <select
                id="prio-grade"
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="h-11 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#0B1220] sm:w-auto"
              >
                <option value="ALL">Semua Status Kelayakan</option>
                <option value="PERLU_PENDAMPINGAN">Perlu Pendampingan (Skor &lt; 65)</option>
                <option value="LAYAK">Layak Diajukan KUR (Skor &gt;= 65)</option>
              </select>
            </div>
          </div>

          {priorities.items.length === 0 ? (
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-8 text-center text-[14px] text-[#5A6475]">
              Tidak ada UMKM binaan yang cocok dengan filter kecamatan/status saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF]">
              <table className="w-full min-w-[720px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#0B1220]/8 bg-[#EEF2F8]/60 text-[12px] font-semibold uppercase tracking-wide text-[#5A6475]">
                    <th className="px-5 py-3.5">Nama Usaha & Pemilik</th>
                    <th className="px-4 py-3.5">Kecamatan & Sektor</th>
                    <th className="px-4 py-3.5">Skor & Status KUR</th>
                    <th className="px-4 py-3.5">Prioritas Binaan</th>
                    <th className="px-4 py-3.5">Transaksi Terakhir</th>
                    <th className="px-5 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0B1220]/8">
                  {priorities.items.map((item) => {
                    const prioMeta = PRIORITY_META[item.priority] || PRIORITY_META.SEDANG;
                    const gradeMeta =
                      READINESS_GRADE_META[item.readiness_grade] || READINESS_GRADE_META.BELUM_SIAP;
                    return (
                      <tr key={item.id} className="hover:bg-[#FCFCFE]">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#0B1220]">{item.business_name}</p>
                          <p className="text-[12px] text-[#5A6475]">{item.owner_name}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-[#0B1220]">{item.district}</p>
                          <p className="text-[12px] text-[#5A6475]">{item.sector}</p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold tabular-nums text-[#0B1220]">
                              {item.readiness_score}/100
                            </span>
                            <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium ${gradeMeta.lightBadgeClass}`}>
                              {gradeMeta.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${prioMeta.badgeClass}`}>
                            {prioMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-[13px] text-[#5A6475]">
                          {formatDateId(item.last_tx_date)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedUmkm(item)}
                            className="inline-flex min-h-[40px] items-center rounded-full bg-[#EEF2F8] px-4 text-[13px] font-medium text-[#1257E3] hover:bg-[#DCEBFD]"
                          >
                            Rincian
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activities ? (
        /* TAB 3: MONITORING AKTIVITAS */
        <div className="mt-6 space-y-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-xl">
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5">
              <dt className="text-[13px] font-medium text-[#5A6475]">Pengguna Aktif (24 Jam)</dt>
              <dd className="mt-2 text-[28px] font-semibold tabular-nums text-[#1257E3]">
                {activities.active_users_24h}
              </dd>
              <dd className="mt-1 text-[12px] text-[#5A6475]">Akun tercatat beraktivitas</dd>
            </div>
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5">
              <dt className="text-[13px] font-medium text-[#5A6475]">Aktivitas Hari Ini</dt>
              <dd className="mt-2 text-[28px] font-semibold tabular-nums text-[#0B1220]">
                {activities.actions_today}
              </dd>
              <dd className="mt-1 text-[12px] text-[#5A6475]">Sejak pukul 00.00 waktu lokal</dd>
            </div>
          </dl>

          <section className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-[#0B1220]">
              Rincian Jenis Aktivitas Hari Ini
            </h2>
            {activities.today_breakdown.length === 0 ? (
              <p className="mt-2 text-[13px] text-[#5A6475]">Belum ada aktivitas tercatat hari ini.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {activities.today_breakdown.map((b) => (
                  <span
                    key={b.action_type}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#DCEBFD] px-3.5 text-[13px] font-medium text-[#1257E3]"
                  >
                    <strong className="tabular-nums">{b.count}</strong>
                    <span>{ACTION_TYPE_LABELS[b.action_type] || b.action_type}</span>
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-[#0B1220]">
              Peran Mana yang Paling Aktif dalam 30 Hari Terakhir?
            </h2>
            <div className="mt-4 space-y-3">
              {activities.role_distribution_30d.map((r) => {
                const roleLabel = ROLE_META[r.actor_role]?.label || r.actor_role;
                const widthPct = Math.max(6, Math.round((Number(r.count) / maxRoleCount) * 100));
                return (
                  <div key={r.actor_role} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#0B1220]">{roleLabel}</span>
                      <span className="font-medium tabular-nums text-[#5A6475]">{r.count} aksi</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2F8]">
                      <div
                        className="h-full rounded-full bg-[#1257E3]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="overflow-x-auto rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF]">
            <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#0B1220]/8 bg-[#EEF2F8]/60 text-[12px] font-semibold uppercase tracking-wide text-[#5A6475]">
                  <th className="px-5 py-3.5">Waktu</th>
                  <th className="px-4 py-3.5">Pelaku / Organisasi</th>
                  <th className="px-4 py-3.5">Peran</th>
                  <th className="px-5 py-3.5">Rincian Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1220]/8">
                {activities.recent_activities.map((act) => {
                  const rMeta = ROLE_META[act.actor_role] || ROLE_META.UMKM_OWNER;
                  return (
                    <tr key={act.id} className="hover:bg-[#FCFCFE]">
                      <td className="whitespace-nowrap px-5 py-3.5 text-[13px] text-[#5A6475]">
                        {formatRelativeTimeId(act.created_at)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#0B1220]">{act.actor_name}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium ${rMeta.badgeClass}`}>
                          {rMeta.shortLabel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#5A6475]">{act.action_detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {/* Modal Rincian Pendampingan UMKM */}
      <AnimatePresence>
        {selectedUmkm && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mentorship-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedUmkm(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/45 px-4 py-6 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              className="clearday-float-shadow w-full max-w-lg rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${(PRIORITY_META[selectedUmkm.priority] || PRIORITY_META.SEDANG).badgeClass}`}>
                    {(PRIORITY_META[selectedUmkm.priority] || PRIORITY_META.SEDANG).label}
                  </span>
                  <h2 id="mentorship-modal-title" className="mt-2 text-[20px] font-semibold text-[#0B1220]">
                    {selectedUmkm.business_name}
                  </h2>
                  <p className="text-[13px] text-[#5A6475]">
                    Pemilik: {selectedUmkm.owner_name} | Kec. {selectedUmkm.district}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup rincian binaan"
                  onClick={() => setSelectedUmkm(null)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#EEF2F8] text-[#0B1220]"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>

              <div className="mt-4 rounded-[16px] bg-[#EEF2F8] p-4 text-[13px] text-[#0B1220]">
                <strong>Catatan Pendampingan:</strong> {selectedUmkm.priority_reason}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-[14px] bg-[#FCFCFE] p-3 ring-1 ring-[#0B1220]/8">
                  <dt className="text-[#5A6475]">Skor Kesiapan</dt>
                  <dd className="mt-1 text-[18px] font-semibold tabular-nums text-[#1257E3]">
                    {selectedUmkm.readiness_score}/100
                  </dd>
                </div>
                <div className="rounded-[14px] bg-[#FCFCFE] p-3 ring-1 ring-[#0B1220]/8">
                  <dt className="text-[#5A6475]">Rasio DSR</dt>
                  <dd className="mt-1 text-[18px] font-semibold tabular-nums text-[#0B1220]">
                    {formatPercent(selectedUmkm.dsr_percent)}
                  </dd>
                </div>
                <div className="rounded-[14px] bg-[#FCFCFE] p-3 ring-1 ring-[#0B1220]/8">
                  <dt className="text-[#5A6475]">Rata-rata Laba / Bulan</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-[#176B39]">
                    {formatIdr(selectedUmkm.monthly_net_profit)}
                  </dd>
                </div>
                <div className="rounded-[14px] bg-[#FCFCFE] p-3 ring-1 ring-[#0B1220]/8">
                  <dt className="text-[#5A6475]">Kelengkapan Legalitas</dt>
                  <dd className="mt-1 font-semibold text-[#0B1220]">
                    {selectedUmkm.legal_completeness_count}/3 Dokumen
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedUmkm(null)}
                  className="clearday-btn-primary inline-flex h-11 items-center rounded-full px-6 text-[14px] font-medium"
                >
                  Tutup Rincian
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
