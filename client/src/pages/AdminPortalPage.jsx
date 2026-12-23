import { useCallback, useEffect, useState } from 'react';
import {
  getAdminSystemMetrics,
  getAdminUsers,
  updateAdminUserRole,
} from '../api/client.js';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AppLink } from '../lib/router.js';
import { ROLE_META, SOURCE_META, formatRelativeTimeId } from '../utils/formatters.js';

function getAdminView(pathname) {
  if (pathname === '/admin/pengguna') return 'PENGGUNA';
  if (pathname === '/admin/sistem') return 'SISTEM';
  return 'IKHTISAR';
}

const FEATURE_LABELS = {
  parse_transaction: 'Pencatatan Transaksi Harian',
  audit_narrative_pending: 'Ringkasan Evaluasi Awal',
  audit_narrative_approved: 'Ringkasan Final Dossier',
  assistant_qa: 'Tanya Jawab Asisten Siaga',
};

const PORTAL_SHORTCUTS = [
  {
    to: '/pembina/aktivitas',
    title: 'Pemantauan Aktivitas',
    desc: 'Pantau riwayat aktivitas harian pengguna di seluruh portal.',
  },
  {
    to: '/pembina/prioritas',
    title: 'Prioritas Pendampingan UMKM',
    desc: 'Daftar UMKM binaan berdasarkan skor kesiapan dan kelengkapan berkas.',
  },
  {
    to: '/pembina',
    title: 'Ringkasan Wilayah',
    desc: 'Statistik kelayakan KUR per kecamatan dan tren keaktifan bulanan.',
  },
  {
    to: '/bank',
    title: 'Portal Verifikasi Mitra Bank',
    desc: 'Tinjau pengajuan berkas KUR dari UMKM yang telah memberi izin akses.',
  },
  {
    to: '/admin/pengguna',
    title: 'Kelola Peran Pengguna',
    desc: 'Atur hak akses akun antara Pemilik UMKM, Pembina, dan Analis Bank.',
  },
  {
    to: '/admin/sistem',
    title: 'Kesehatan Sistem',
    desc: 'Ukuran basis data, penggunaan layanan AI, dan catatan gangguan.',
  },
];

export default function AdminPortalPage({ pathname, onNotify }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const view = getAdminView(pathname);

  const [systemData, setSystemData] = useState(null);
  const [users, setUsers] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (view === 'PENGGUNA') {
        const res = await getAdminUsers();
        setUsers(res.users || []);
      } else {
        const sys = await getAdminSystemMetrics();
        setSystemData(sys);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat data Portal Super Admin.');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, view]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function handleRoleChange(targetUserId, nextRole) {
    setUpdatingId(targetUserId);
    setError('');
    try {
      const res = await updateAdminUserRole(targetUserId, nextRole);
      setUsers((prev) =>
        prev.map((u) => (Number(u.id) === Number(targetUserId) ? { ...u, role: res.user.role } : u))
      );
      onNotify?.(`Peran akun ${res.user.email} berhasil diubah menjadi ${ROLE_META[res.user.role]?.label || res.user.role}.`);
    } catch (err) {
      setError(err.message || 'Gagal mengubah peran pengguna.');
    } finally {
      setUpdatingId(null);
    }
  }

  if (!isSuperAdmin) {
    return (
      <main id="main-workspace" className="mx-auto max-w-[960px] px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 text-center sm:p-8">
          <h1 className="text-[28px] font-normal tracking-[0.025em] text-[#EEF1F6]">
            Portal Khusus Super Admin SiagaKur
          </h1>
          <p className="mx-auto mt-2.5 max-w-[60ch] text-[14px] leading-relaxed text-[#8793A8]">
            Halaman pengelolaan peran pengguna dan kesehatan sistem hanya dapat dibuka dengan
            akun Administrator Sistem.
          </p>
          <AppLink
            to="/masuk"
            className="clearday-btn-primary mt-6 inline-flex h-12 items-center rounded-[10px] px-6 text-[15px] font-bold"
          >
            Masuk Akun
          </AppLink>
        </div>
      </main>
    );
  }

  return (
    <div className="siaga-dashboard-backdrop min-h-[calc(100vh-72px)]">
    <main id="main-workspace" className="mx-auto max-w-[1312px] px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="siaga-page-h1">
            {view === 'PENGGUNA'
              ? 'Kelola Pengguna & Hak Akses'
              : view === 'SISTEM'
                ? 'Kesehatan Sistem & Layanan AI'
                : 'Portal Super Admin SiagaKur'}
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-[15px] leading-relaxed text-[#8793A8] sm:text-[16px]">
            {view === 'PENGGUNA'
              ? 'Atur peran akun pengguna; peran Super Admin dikunci untuk keamanan sistem'
              : 'Ringkasan kesehatan layanan, penggunaan mode AI, dan catatan gangguan terbaru'}
          </p>
        </div>

        <nav aria-label="Menu super admin" className="flex flex-nowrap gap-5 overflow-x-auto border-b border-[#27406B] sm:flex-wrap sm:overflow-visible md:border-b-0">
          {[
            { to: '/admin', id: 'IKHTISAR', label: 'Ikhtisar Portal' },
            { to: '/admin/pengguna', id: 'PENGGUNA', label: 'Kelola Pengguna' },
            { to: '/admin/sistem', id: 'SISTEM', label: 'Kesehatan Sistem' },
          ].map((tab) => (
            <AppLink
              key={tab.id}
              to={tab.to}
              aria-current={view === tab.id ? 'page' : undefined}
              className={`siaga-nav-link-clean shrink-0 whitespace-nowrap border-b-2 pb-2 text-[14px] ${
                view === tab.id
                  ? 'border-[#8FB4E3] font-semibold text-[#8FB4E3]'
                  : 'border-transparent font-medium text-[#8793A8] hover:text-[#EEF1F6]'
              }`}
            >
              {tab.label}
            </AppLink>
          ))}
        </nav>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-[14px] border border-[#FCA5A5]/30 bg-[#3D1522] px-4 py-3 text-[14px] font-medium text-[#FCA5A5]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 rounded-[20px] border border-[#27406B] bg-[#16294A] p-8 text-[14px] text-[#8793A8]">
          Memuat data administrasi...
        </div>
      ) : view === 'IKHTISAR' && systemData ? (
        <div className="mt-8 space-y-6">
          <div className="rounded-[20px] border border-[#8FB4E3]/30 bg-[#1F3963]/85 p-6">
            <p className="text-[13px] font-semibold text-[#8FB4E3]">
              Status sistem terkini
            </p>
            <p className="mt-1.5 max-w-[70ch] text-[14px] leading-relaxed tabular-nums text-[#EEF1F6]">
              {systemData.metrics.total_users} akun terdaftar ({systemData.metrics.total_umkm} profil UMKM,{' '}
              {systemData.metrics.total_transactions} transaksi), ukuran basis data{' '}
              <strong>{systemData.metrics.db_size_pretty}</strong>, mode pencatatan aktif:{' '}
              <strong>
                {(SOURCE_META[systemData.metrics.ai_active_mode] || SOURCE_META.RULE_FALLBACK).label}
              </strong>, dan{' '}
              <strong>{systemData.recent_errors.length}</strong> gangguan server tercatat.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PORTAL_SHORTCUTS.map((card, idx) => (
              <ScrollFadeUp key={card.to} delay={idx * 0.05} className="h-full">
                <AppLink
                  to={card.to}
                  className="siaga-glossy-card wayfarer-lift-card flex h-full flex-col justify-between rounded-[20px] p-6 sm:p-8"
                >
                  <div>
                    <h2 className="text-[20px] font-bold leading-[1.2] tracking-[0.01em] text-[#EEF1F6]">{card.title}</h2>
                    <p className="mt-2.5 max-w-[42ch] text-[13px] leading-relaxed text-[#8793A8]">{card.desc}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center text-[13px] font-semibold text-[#8FB4E3]">
                    Buka Modul
                  </span>
                </AppLink>
              </ScrollFadeUp>
            ))}
          </div>
        </div>
      ) : view === 'PENGGUNA' ? (
        <div className="mt-8 overflow-x-auto rounded-[20px] border border-[#27406B] bg-[#16294A]">
          <table className="w-full min-w-[700px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#27406B] bg-[#10223F] text-[12px] font-semibold text-[#8793A8]">
                <th className="px-6 py-3.5">Nama Usaha / Organisasi</th>
                <th className="px-4 py-3.5">Email Akun</th>
                <th className="px-4 py-3.5">Peran Aktif</th>
                <th className="px-6 py-3.5 text-right">Ubah Peran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27406B]">
              {users.map((u) => {
                const rMeta = ROLE_META[u.role] || ROLE_META.UMKM_OWNER;
                const locked = u.role === 'SUPER_ADMIN';
                return (
                  <tr key={u.id} className="hover:bg-[#1B3259]/75">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#EEF1F6]">
                        {u.business_name || u.organization_name || u.full_name}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#8793A8]">{u.full_name}</p>
                    </td>
                    <td className="px-4 py-4 font-mono text-[13px] text-[#8793A8]">{u.email}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold ${rMeta.badgeClass}`}>
                        {rMeta.shortLabel}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {locked ? (
                        <span className="text-[13px] font-medium text-[#8793A8]">
                          Dikunci (Database)
                        </span>
                      ) : (
                        <>
                          <label htmlFor={`role-select-${u.id}`} className="sr-only">
                            Ubah peran {u.email}
                          </label>
                          <select
                            id={`role-select-${u.id}`}
                            value={u.role}
                            disabled={updatingId === u.id}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="h-10 rounded-[12px] border border-[#27406B] bg-[#0C1B33] px-3 text-[13px] font-medium text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                          >
                            <option value="UMKM_OWNER">Pemilik UMKM</option>
                            <option value="PEMBINA_UMKM">Pembina UMKM (Dinas)</option>
                            <option value="BANK_ANALYST">Mitra Bank KUR</option>
                          </select>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : systemData ? (
        /* TAB 3: OBSERVABILITAS SISTEM */
        <div className="mt-8 space-y-6">
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Total Pengguna</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#EEF1F6]">
                {systemData.metrics.total_users}
              </dd>
            </div>
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Total Profil UMKM</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#EEF1F6]">
                {systemData.metrics.total_umkm}
              </dd>
            </div>
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Ukuran Basis Data</dt>
              <dd className="mt-2 text-[28px] font-bold tracking-[-0.025em] tabular-nums text-[#8FB4E3]">
                {systemData.metrics.db_size_pretty}
              </dd>
            </div>
            <div className="siaga-glossy-card rounded-[20px] p-5 sm:p-6">
              <dt className="text-[13px] font-medium text-[#8793A8]">Status Basis Data</dt>
              <dd className="mt-2 inline-flex items-center gap-2 text-[22px] font-bold tracking-[-0.02em] text-[#6EE7B7]">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#6EE7B7]" />
                <span>Sehat</span>
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* AI Invocation Telemetry */}
            <section className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="siaga-section-h2">
                  Pemakaian Layanan AI vs Mode Otomatis (7 Hari)
                </h2>
                <span className="inline-flex h-6 items-center rounded-full border border-[#27406B] bg-[#0C1B33] px-2.5 font-mono text-[12px] font-medium tabular-nums text-[#8793A8]">
                  Batas respons: {systemData.metrics.groq_timeout_ms}ms
                </span>
              </div>
              <p className="mt-1.5 max-w-[65ch] text-[13px] leading-relaxed text-[#8793A8]">
                Saat layanan AI tidak aktif atau lambat, sistem otomatis beralih ke mode lokal agar transaksi tetap lancar.
              </p>

              {systemData.ai_usage_7d.length === 0 ? (
                <p className="mt-5 rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-4 text-[13px] text-[#8793A8]">
                  Belum ada catatan penggunaan layanan AI dalam 7 hari terakhir.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {systemData.ai_usage_7d.map((item) => {
                    const total = Math.max(1, Number(item.total_count));
                    const groqPct = Math.round((Number(item.groq_count) / total) * 100);
                    const fbPct = 100 - groqPct;
                    return (
                      <div key={item.feature_key} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="font-semibold text-[#EEF1F6]">
                            {FEATURE_LABELS[item.feature_key] || item.feature_key}
                          </span>
                          <span className="tabular-nums text-[#8793A8]">
                            {item.groq_count} AI Aktif | {item.fallback_count} Mode Otomatis (rata-rata{' '}
                            {item.avg_latency_ms}ms)
                          </span>
                        </div>
                        <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#0C1B33]">
                          {groqPct > 0 && (
                            <div
                              className="h-full bg-[#6EE7B7]"
                              style={{ width: `${groqPct}%` }}
                              title={`AI Aktif: ${groqPct}%`}
                            />
                          )}
                          {fbPct > 0 && (
                            <div
                              className="h-full bg-[#8FB4E3]"
                              style={{ width: `${fbPct}%` }}
                              title={`Mode Otomatis: ${fbPct}%`}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Server Error Logs */}
            <section className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8 lg:col-span-5">
              <h2 className="siaga-section-h2">
                Catatan Gangguan Server
              </h2>
              <p className="mt-1.5 max-w-[60ch] text-[13px] leading-relaxed text-[#8793A8]">
                Mencatat gangguan teknis yang terjadi pada layanan server.
              </p>

              {systemData.recent_errors.length === 0 ? (
                <div className="mt-5 rounded-[14px] border border-[#34D399]/30 bg-[#0D3B2E]/80 p-4 text-[13px] font-medium leading-relaxed text-[#6EE7B7]">
                  Tidak ada gangguan tercatat. Seluruh layanan berjalan normal.
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#27406B]">
                  {systemData.recent_errors.map((errItem) => (
                    <div key={errItem.id} className="py-3 text-[13px]">
                      <p className="font-semibold text-[#FCA5A5]">{errItem.error_message}</p>
                      <p className="mt-0.5 font-mono text-[12px] text-[#8793A8]">
                        {errItem.route_path} | {formatRelativeTimeId(errItem.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Access Control Summary */}
          <section className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="siaga-section-h2">
                  Ringkasan Hak Akses Halaman
                </h2>
                <p className="mt-1.5 max-w-[65ch] text-[13px] leading-relaxed text-[#8793A8]">
                  Daftar halaman yang dapat diakses oleh masing-masing peran pengguna
                </p>
              </div>
              <AppLink
                to="/admin/pengguna"
                className="inline-flex min-h-[40px] items-center rounded-[10px] border border-[#27406B] bg-[#0C1B33] px-4 text-[13px] font-medium text-[#EEF1F6] hover:border-[#8FB4E3]/50 hover:bg-[#1F3963] hover:text-[#8FB4E3]"
              >
                Kelola Pengguna
              </AppLink>
            </div>

            <div className="mt-5 divide-y divide-[#27406B]">
              {systemData.permission_matrix.map((row) => (
                <div
                  key={row.route}
                  className="flex flex-col justify-between gap-2.5 py-3.5 text-[13px] sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded-[6px] border border-[#27406B] bg-[#0C1B33] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#8FB4E3]">
                      {row.route}
                    </code>
                    <span className="leading-relaxed text-[#8793A8]">{row.description}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {row.roles.map((r) => (
                      <span
                        key={r}
                        className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${(ROLE_META[r] || ROLE_META.UMKM_OWNER).badgeClass}`}
                      >
                        {(ROLE_META[r] || ROLE_META.UMKM_OWNER).shortLabel}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </main>
    </div>
  );
}
