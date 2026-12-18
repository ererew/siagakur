import { useEffect, useState } from 'react';
import { getDemoAccounts } from '../api/client.js';
import { defaultHomeForRole, useAuth } from '../context/AuthContext.jsx';
import { navigateTo } from '../lib/router.js';
import { ROLE_META } from '../utils/formatters.js';

const DISTRICTS = ['Coblong', 'Buahbatu', 'Lengkong', 'Cicendo', 'Sukajadi'];
const TENORS = [12, 18, 24, 36, 48, 60];

export default function AuthPage({ initialMode = 'LOGIN', onAuthSuccess }) {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [sector, setSector] = useState('');
  const [district, setDistrict] = useState('Coblong');
  const [targetPlafon, setTargetPlafon] = useState('20000000');
  const [targetTenor, setTargetTenor] = useState('24');

  const [submitting, setSubmitting] = useState(false);
  const [quickLoadingEmail, setQuickLoadingEmail] = useState('');
  const [error, setError] = useState('');

  const [demoAccounts, setDemoAccounts] = useState([]);
  const [demoLoading, setDemoLoading] = useState(true);
  const [demoError, setDemoError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getDemoAccounts();
        if (active) setDemoAccounts(res.accounts || []);
      } catch (err) {
        if (active) setDemoError(err.message || 'Gagal memuat daftar akun demo.');
      } finally {
        if (active) setDemoLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleLoginSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const session = await login({ email, password });
      onAuthSuccess?.(`Selamat datang, ${session.user.organization_name || session.user.full_name}.`);
      navigateTo(defaultHomeForRole(session.user.role));
    } catch (err) {
      setError(err.message || 'Gagal masuk ke akun.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const session = await register({
        full_name: fullName,
        email,
        password,
        business_name: businessName,
        sector,
        district,
        target_plafon: Number(targetPlafon),
        target_tenor: Number.parseInt(targetTenor, 10),
      });
      onAuthSuccess?.(`Akun UMKM "${businessName}" berhasil dibuat dan diaktifkan.`);
      navigateTo(defaultHomeForRole(session.user.role));
    } catch (err) {
      setError(err.message || 'Gagal mendaftarkan akun UMKM.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickDemoLogin(demoEmail) {
    setQuickLoadingEmail(demoEmail);
    setError('');
    try {
      const session = await login({ email: demoEmail, password: 'siagakur123' });
      onAuthSuccess?.(
        `Masuk sebagai ${session.user.organization_name || session.user.full_name} (${ROLE_META[session.user.role]?.shortLabel || session.user.role}).`
      );
      navigateTo(defaultHomeForRole(session.user.role));
    } catch (err) {
      setError(err.message || 'Gagal masuk menggunakan akun demo.');
    } finally {
      setQuickLoadingEmail('');
    }
  }

  return (
    <main id="main-workspace" className="mx-auto max-w-[1160px] px-5 pb-20 pt-24 md:px-8 md:pt-28">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#0B1220] md:text-[36px]">
          {mode === 'REGISTER' ? 'Daftar Akun UMKM Baru' : 'Masuk ke SiagaKur'}
        </h1>
        <p className="mt-2 text-[15px] text-[#5A6475]">
          Masuk dengan akun Anda atau pilih salah satu akun uji coba di samping untuk langsung membuka portal.
        </p>
      </div>

      {user && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[#DCEBFD]/70 px-4 py-3 text-[14px] text-[#0B1220]">
          <span>
            Anda saat ini masuk sebagai{' '}
            <strong>{user.organization_name || user.full_name}</strong> ({user.email}). Memilih
            akun lain di bawah akan langsung mengganti sesi aktif.
          </span>
          <button
            type="button"
            onClick={() => navigateTo(defaultHomeForRole(user.role))}
            className="inline-flex min-h-[40px] items-center rounded-full bg-[#1257E3] px-4 text-[13px] font-medium text-[#FFFFFF]"
          >
            Kembali ke Portal Aktif
          </button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Form Login / Register */}
        <section
          aria-label={mode === 'REGISTER' ? 'Form pendaftaran UMKM' : 'Form masuk akun'}
          className="rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-6 sm:p-7 lg:col-span-5"
        >
          <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[#EEF2F8] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('LOGIN');
                navigateTo('/masuk', { replace: true });
              }}
              className={`min-h-[42px] rounded-full text-[14px] font-medium transition-colors ${
                mode === 'LOGIN'
                  ? 'bg-[#FFFFFF] text-[#0B1220] shadow-xs'
                  : 'text-[#5A6475] hover:text-[#0B1220]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('REGISTER');
                navigateTo('/daftar', { replace: true });
              }}
              className={`min-h-[42px] rounded-full text-[14px] font-medium transition-colors ${
                mode === 'REGISTER'
                  ? 'bg-[#FFFFFF] text-[#0B1220] shadow-xs'
                  : 'text-[#5A6475] hover:text-[#0B1220]'
              }`}
            >
              Daftar UMKM
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[14px] bg-[#FDE7E5] px-4 py-3 text-[13px] font-medium text-[#C5221F]"
            >
              {error}
            </div>
          )}

          {mode === 'LOGIN' ? (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="auth-email" className="text-[13px] font-medium text-[#0B1220]">
                  Alamat Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@siagakur.id"
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="text-[13px] font-medium text-[#0B1220]">
                  Kata Sandi
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="clearday-btn-primary inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-[15px] font-medium"
              >
                {submitting ? 'Memverifikasi...' : 'Masuk ke Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reg-business" className="text-[13px] font-medium text-[#0B1220]">
                  Nama Usaha UMKM
                </label>
                <input
                  id="reg-business"
                  type="text"
                  required
                  maxLength={150}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Contoh: Roastery Kopi Priangan"
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-owner" className="text-[13px] font-medium text-[#0B1220]">
                    Nama Pemilik
                  </label>
                  <input
                    id="reg-owner"
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap pemilik"
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-district" className="text-[13px] font-medium text-[#0B1220]">
                    Kecamatan Usaha
                  </label>
                  <select
                    id="reg-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-sector" className="text-[13px] font-medium text-[#0B1220]">
                  Sektor Usaha
                </label>
                <input
                  id="reg-sector"
                  type="text"
                  required
                  maxLength={100}
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  placeholder="Contoh: Kuliner, Ritel Sembako, Kriya"
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-plafon" className="text-[13px] font-medium text-[#0B1220]">
                    Target Plafon KUR (Rp)
                  </label>
                  <input
                    id="reg-plafon"
                    type="number"
                    min="1000000"
                    max="500000000"
                    step="1"
                    required
                    value={targetPlafon}
                    onChange={(e) => setTargetPlafon(e.target.value)}
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] tabular-nums text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-tenor" className="text-[13px] font-medium text-[#0B1220]">
                    Tenor (Bulan)
                  </label>
                  <select
                    id="reg-tenor"
                    value={targetTenor}
                    onChange={(e) => setTargetTenor(e.target.value)}
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                  >
                    {TENORS.map((m) => (
                      <option key={m} value={String(m)}>
                        {m} Bulan
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="text-[13px] font-medium text-[#0B1220]">
                  Email Akun
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pemilik@usaha.id"
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="text-[13px] font-medium text-[#0B1220]">
                  Kata Sandi Baru (min. 6 karakter)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#7C8799] bg-[#FFFFFF] px-4 text-[16px] text-[#0B1220] focus:border-2 focus:border-[#1257E3]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="clearday-btn-primary inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-[15px] font-medium"
              >
                {submitting ? 'Membuat Akun...' : 'Daftar & Buka Workspace UMKM'}
              </button>
            </form>
          )}
        </section>

        {/* 1-Click 8 Demo Accounts Panel */}
        <section
          aria-label="Daftar 8 akun demo 4 peran"
          className="rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-6 sm:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#0B1220]">
                Akun Uji Coba Siap Pakai (4 Peran)
              </h2>
              <p className="mt-1 text-[13px] text-[#5A6475]">
                Klik <strong>Buka Portal</strong> untuk langsung masuk, atau klik <strong>Isi Form</strong> bila ingin mencoba login manual.
              </p>
            </div>
          </div>

          {demoLoading ? (
            <p className="mt-6 text-[14px] text-[#5A6475]">Memuat daftar akun demo dari database...</p>
          ) : demoError ? (
            <p role="alert" className="mt-6 rounded-[14px] bg-[#FDE7E5] p-4 text-[13px] font-medium text-[#C5221F]">
              {demoError}
            </p>
          ) : demoAccounts.length === 0 ? (
            <p className="mt-6 rounded-[14px] bg-[#EEF2F8] p-4 text-[13px] text-[#5A6475]">
              Belum ada akun demo di database. Jalankan npm run db:reset --prefix server terlebih dahulu.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {[
                {
                  role: 'UMKM_OWNER',
                  heading: '1. Pemilik UMKM (5 Skenario Usaha)',
                  subtitle: 'Workspace pembukuan, audit HITL, laporan PPh Final & Bank Consent',
                },
                {
                  role: 'PEMBINA_UMKM',
                  heading: '2. Pembina UMKM / Dinas Koperasi',
                  subtitle: 'Persebaran kelayakan per kecamatan, prioritas binaan & monitoring aktivitas',
                },
                {
                  role: 'BANK_ANALYST',
                  heading: '3. Mitra Bank Penyalur KUR',
                  subtitle: 'Review Dossier KUR khusus UMKM yang menyalakan Bank Consent',
                },
                {
                  role: 'SUPER_ADMIN',
                  heading: '4. Super Admin Sistem',
                  subtitle: 'Akses lintas portal, kelola peran pengguna & observabilitas sistem',
                },
              ].map((group) => {
                const groupAccounts = demoAccounts.filter((a) => a.role === group.role);
                if (groupAccounts.length === 0) return null;
                return (
                  <div key={group.role} className="space-y-2.5">
                    <div className="border-b border-[#0B1220]/8 pb-1.5">
                      <h3 className="text-[14px] font-semibold text-[#0B1220]">{group.heading}</h3>
                      <p className="text-[12px] text-[#5A6475]">{group.subtitle}</p>
                    </div>
                    {groupAccounts.map((acc) => {
                      const isBusy = quickLoadingEmail === acc.email;
                      const isCurrent = user?.email === acc.email;
                      const isDefaultStarter = acc.email === 'sari.katering@siagakur.id';
                      return (
                        <div
                          key={acc.email}
                          className={`flex flex-col justify-between gap-3 rounded-[16px] border p-3.5 sm:flex-row sm:items-center ${
                            isCurrent || isDefaultStarter
                              ? 'border-[#1257E3]/35 bg-[#DCEBFD]/25'
                              : 'border-[#0B1220]/8 bg-[#FCFCFE]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[14px] font-semibold text-[#0B1220]">
                                {acc.business_name || acc.organization_name || acc.full_name}
                              </p>
                              {isDefaultStarter && (
                                <span className="inline-flex h-5 items-center rounded-full bg-[#1257E3] px-2 text-[11px] font-semibold text-[#FFFFFF]">
                                  Mulai Cepat
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[12px] text-[#0B1220]">
                              <span className="font-medium text-[#5A6475]">Email:</span>{' '}
                              <code className="font-semibold text-[#1257E3]">{acc.email}</code>
                              {' | '}
                              <span className="font-medium text-[#5A6475]">Password:</span>{' '}
                              <code className="rounded bg-[#EEF2F8] px-1.5 py-0.5 font-semibold text-[#0B1220]">
                                siagakur123
                              </code>
                            </p>
                            <p className="mt-1 text-[12px] text-[#5A6475]">{acc.demo_hint}</p>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setMode('LOGIN');
                                setEmail(acc.email);
                                setPassword('siagakur123');
                                setError('');
                                navigateTo('/masuk', { replace: true });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#EEF2F8] px-3.5 text-[12px] font-medium text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3]"
                            >
                              Isi Form
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(quickLoadingEmail)}
                              onClick={() => handleQuickDemoLogin(acc.email)}
                              className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#0B1220] px-4 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#1257E3] disabled:opacity-50"
                            >
                              {isBusy ? 'Membuka...' : isCurrent ? 'Portal Aktif' : 'Buka Portal'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
