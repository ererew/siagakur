import { useEffect, useState } from 'react';
import { getDemoAccounts } from '../api/client.js';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import { defaultHomeForRole, useAuth } from '../context/AuthContext.jsx';
import { navigateTo } from '../lib/router.js';
import { ROLE_META } from '../utils/formatters.js';

const DISTRICTS = ['Coblong', 'Buahbatu', 'Lengkong', 'Cicendo', 'Sukajadi'];
const TENORS = [12, 18, 24, 36, 48, 60];

const UMKM_SCENARIO_META = {
  'sari.katering@siagakur.id': {
    order: 1,
    badge: 'Mulai Cepat',
    badgeClass: 'bg-[#2F240E] text-[#FFFFFF]',
  },
  'rahmat.sembako@siagakur.id': {
    order: 2,
    badge: 'Siap Cetak PDF',
    badgeClass: 'bg-[#DFF5E4] text-[#176B39]',
  },
  'rina.batik@siagakur.id': {
    order: 3,
    badge: 'Uji Pajak PPh',
    badgeClass: 'bg-[#FFF2E6] text-[#8A3808]',
  },
  'reza.kopi@siagakur.id': {
    order: 4,
    badge: 'Perlu Tinjauan',
    badgeClass: 'bg-[#FEF3C7] text-[#853A0A]',
  },
  'usaha.baru@siagakur.id': {
    order: 5,
    badge: 'Usaha Baru',
    badgeClass: 'bg-[#F5F3EF] text-[#605549]',
  },
};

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
        if (active) setDemoError(err.message || 'Gagal memuat daftar profil UMKM contoh.');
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
      setError(err.message || 'Gagal masuk ke profil usaha contoh.');
    } finally {
      setQuickLoadingEmail('');
    }
  }

  return (
    <main id="main-workspace" className="mx-auto max-w-[1312px] px-5 pb-20 pt-8 md:px-8 md:pt-10">
      <div className="max-w-2xl">
        <h1 className="text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-[#291F18] md:text-[42px]">
          {mode === 'REGISTER' ? 'Daftar Akun UMKM Baru' : 'Masuk ke SiagaKur'}
        </h1>
        <p className="mt-2.5 text-[16px] leading-[1.6] text-[#605549]">
          Masuk dengan akun Anda pada form berikut, atau gunakan mode cepat UMKM pada daftar profil contoh untuk langsung mencoba workspace.
        </p>
        <div className="mt-4 lg:hidden">
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('mode-cepat-umkm')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="nera-btn-primary min-h-[44px] px-4 text-[13px]"
          >
            <span>Langsung Coba Profil Contoh</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M8 3.5v9M4.5 9l3.5 3.5L11.5 9" />
            </svg>
          </button>
        </div>
      </div>

      {user && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#FF6A00]/25 bg-[#FFF2E6] px-4 py-3 text-[14px] text-[#291F18]">
          <span>
            Anda saat ini masuk sebagai{' '}
            <strong>{user.organization_name || user.full_name}</strong> ({user.email}). Memilih
            akun lain di bawah akan langsung mengganti sesi aktif.
          </span>
          <button
            type="button"
            onClick={() => navigateTo(defaultHomeForRole(user.role))}
            className="inline-flex min-h-[40px] items-center rounded-full bg-[#2F240E] px-4 text-[13px] font-semibold text-[#FFFFFF] transition-colors hover:bg-[#B54500]"
          >
            Kembali ke Portal Aktif
          </button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Form Login / Register */}
        <ScrollFadeUp className="lg:col-span-5">
        <section
          aria-label={mode === 'REGISTER' ? 'Form pendaftaran UMKM' : 'Form masuk akun'}
          className="nera-card-lg p-6 sm:p-7"
        >
          <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[#F5F3EF] p-1 ring-1 ring-[#E0DCD6]">
            <button
              type="button"
              onClick={() => {
                setMode('LOGIN');
                navigateTo('/masuk', { replace: true });
              }}
              className={`min-h-[42px] rounded-full text-[14px] font-bold transition-colors ${
                mode === 'LOGIN'
                  ? 'bg-[#2F240E] text-[#FFFFFF] shadow-xs'
                  : 'text-[#605549] hover:text-[#291F18]'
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
              className={`min-h-[42px] rounded-full text-[14px] font-bold transition-colors ${
                mode === 'REGISTER'
                  ? 'bg-[#2F240E] text-[#FFFFFF] shadow-xs'
                  : 'text-[#605549] hover:text-[#291F18]'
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
                <label htmlFor="auth-email" className="text-[13px] font-medium text-[#291F18]">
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
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="text-[13px] font-medium text-[#291F18]">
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
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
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
                <label htmlFor="reg-business" className="text-[13px] font-medium text-[#291F18]">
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
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-owner" className="text-[13px] font-medium text-[#291F18]">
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
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-district" className="text-[13px] font-medium text-[#291F18]">
                    Kecamatan Usaha
                  </label>
                  <select
                    id="reg-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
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
                <label htmlFor="reg-sector" className="text-[13px] font-medium text-[#291F18]">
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
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-plafon" className="text-[13px] font-medium text-[#291F18]">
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
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] tabular-nums text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-tenor" className="text-[13px] font-medium text-[#291F18]">
                    Tenor (Bulan)
                  </label>
                  <select
                    id="reg-tenor"
                    value={targetTenor}
                    onChange={(e) => setTargetTenor(e.target.value)}
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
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
                <label htmlFor="reg-email" className="text-[13px] font-medium text-[#291F18]">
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
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="text-[13px] font-medium text-[#291F18]">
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
                  className="mt-1.5 h-12 w-full rounded-[14px] border border-[#E0DCD6] bg-[#FFFFFF] px-4 text-[16px] text-[#291F18] focus:border-2 focus:border-[#FF6A00]"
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
        </ScrollFadeUp>

        {/* Mode Cepat Khusus UMKM */}
        <ScrollFadeUp delay={0.08} className="lg:col-span-7">
        <section
          id="mode-cepat-umkm"
          aria-label="Masuk mode cepat khusus UMKM"
          className="nera-card-lg scroll-mt-24 p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[#291F18]">
                Masuk Mode Cepat UMKM
              </h2>
              <p className="mt-1 text-[14px] text-[#605549]">
                Pilih salah satu profil usaha contoh di bawah untuk langsung mencoba pembukuan, simulasi KUR, dan Asisten Siaga.
              </p>
            </div>
          </div>

          {demoLoading ? (
            <p className="mt-6 text-[14px] text-[#605549]">Memuat daftar profil UMKM contoh...</p>
          ) : demoError ? (
            <p role="alert" className="mt-6 rounded-[14px] bg-[#FDE7E5] p-4 text-[13px] font-medium text-[#C5221F]">
              {demoError}
            </p>
          ) : demoAccounts.filter((a) => a.role === 'UMKM_OWNER').length === 0 ? (
            <p className="mt-6 rounded-[14px] bg-[#F5F3EF] p-4 text-[13px] text-[#605549]">
              Belum ada profil UMKM contoh di database. Jalankan seed database terlebih dahulu.
            </p>
          ) : (
            <div className="mt-5 space-y-2.5">
              {demoAccounts
                .filter((a) => a.role === 'UMKM_OWNER')
                .sort((a, b) => {
                  const orderA = UMKM_SCENARIO_META[a.email]?.order ?? 99;
                  const orderB = UMKM_SCENARIO_META[b.email]?.order ?? 99;
                  return orderA - orderB;
                })
                .map((acc) => {
                  const isBusy = quickLoadingEmail === acc.email;
                  const isCurrent = user?.email === acc.email;
                  const isDefaultStarter = acc.email === 'sari.katering@siagakur.id';
                  const scenarioMeta = UMKM_SCENARIO_META[acc.email] || {
                    badge: 'Profil UMKM',
                    badgeClass: 'bg-[#F5F3EF] text-[#605549]',
                  };
                  return (
                    <div
                      key={acc.email}
                      className={`flex flex-col justify-between gap-3 rounded-[14px] border p-4 sm:flex-row sm:items-center ${
                        isCurrent || isDefaultStarter
                          ? 'border-[#FF6A00]/35 bg-[#FFF2E6]'
                          : 'border-[#E0DCD6] bg-[#F5F3EF]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[15px] font-bold text-[#291F18]">
                            {acc.business_name || acc.organization_name || acc.full_name}
                          </p>
                          <span
                            className={`inline-flex h-5 items-center rounded-full px-2.5 text-[11px] font-semibold ${scenarioMeta.badgeClass}`}
                          >
                            {scenarioMeta.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#605549]">
                          <span>Email: </span>
                          <span className="font-semibold text-[#291F18]">{acc.email}</span>
                        </p>
                        <p className="mt-1 text-[12px] text-[#605549]">{acc.demo_hint}</p>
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
                          className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#E0DCD6] bg-[#FFFFFF] px-3.5 text-[12px] font-semibold text-[#291F18] transition-colors hover:border-[#FF6A00]/45 hover:bg-[#FFF2E6] hover:text-[#8A3808]"
                        >
                          Isi Form
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(quickLoadingEmail)}
                          onClick={() => handleQuickDemoLogin(acc.email)}
                          className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#2F240E] px-4 text-[13px] font-semibold text-[#FFFFFF] transition-all hover:-translate-y-0.5 hover:bg-[#B54500] active:scale-[0.97] disabled:opacity-50"
                        >
                          {isBusy ? 'Membuka...' : isCurrent ? 'Portal Aktif' : 'Buka Portal'}
                        </button>
                      </div>
                    </div>
                  );
                })}

              <p className="pt-2 text-[12px] text-[#605549]">
                Sudah memiliki akun terdaftar atau akses mitra resmi? Silakan masuk menggunakan email dan kata sandi melalui form masuk yang tersedia.
              </p>
            </div>
          )}
        </section>
        </ScrollFadeUp>
      </div>
    </main>
  );
}
