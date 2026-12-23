import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import AppTopBar from './components/AppTopBar.jsx';
import SiagaLogo from './components/SiagaLogo.jsx';
import { AuthProvider, defaultHomeForRole, useAuth } from './context/AuthContext.jsx';
import { AppLink, useRouter } from './lib/router.js';
import LandingPage from './pages/LandingPage.jsx';

const AdminPortalPage = lazy(() => import('./pages/AdminPortalPage.jsx'));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const BankPortalPage = lazy(() => import('./pages/BankPortalPage.jsx'));
const PembinaPortalPage = lazy(() => import('./pages/PembinaPortalPage.jsx'));
const UmkmWorkspacePage = lazy(() => import('./pages/UmkmWorkspacePage.jsx'));

function RouteLoadingFallback() {
  return (
    <main id="main-workspace" className="mx-auto max-w-[1312px] px-5 pb-20 pt-10 md:px-8">
      <div className="siaga-glossy-card rounded-[20px] p-8">
        <div className="clearday-shimmer h-7 w-56 rounded-[8px]" />
        <div className="clearday-shimmer mt-3 h-4 w-80 max-w-full rounded-[6px]" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="clearday-shimmer h-28 rounded-[16px]" />
          <div className="clearday-shimmer h-28 rounded-[16px]" />
          <div className="clearday-shimmer h-28 rounded-[16px]" />
          <div className="clearday-shimmer h-28 rounded-[16px]" />
        </div>
      </div>
    </main>
  );
}

function AppShell() {
  const { pathname, hash } = useRouter();
  const { user } = useAuth();
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    if (!statusNotice) return undefined;
    const timer = setTimeout(() => setStatusNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  function renderCurrentRoute() {
    if (pathname === '/' || pathname === '') {
      return <LandingPage />;
    }
    if (pathname === '/masuk') {
      return <AuthPage initialMode="LOGIN" onAuthSuccess={setStatusNotice} />;
    }
    if (pathname === '/daftar') {
      return <AuthPage initialMode="REGISTER" onAuthSuccess={setStatusNotice} />;
    }
    if (pathname.startsWith('/workspace')) {
      return <UmkmWorkspacePage pathname={pathname} onNotify={setStatusNotice} />;
    }
    if (pathname.startsWith('/pembina')) {
      return <PembinaPortalPage pathname={pathname} />;
    }
    if (pathname.startsWith('/bank')) {
      return <BankPortalPage onNotify={setStatusNotice} />;
    }
    if (pathname.startsWith('/admin')) {
      return <AdminPortalPage pathname={pathname} onNotify={setStatusNotice} />;
    }

    return (
      <main id="main-workspace" className="mx-auto max-w-[960px] px-5 pb-20 pt-12 text-center">
        <div className="nera-card-lg p-10">
          <h1 className="text-[28px] font-bold tracking-[0.02em] text-[#102341]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="mt-2 text-[15px] text-[#4F6482]">
            Alamat yang Anda tuju tidak tersedia di aplikasi SiagaKur
          </p>
          <AppLink
            to="/"
            className="nera-btn-primary mt-6 h-11 rounded-[10px] px-6 text-[14px]"
          >
            Kembali ke Beranda
          </AppLink>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#EEF4FB] text-[#102341]">
      <AppTopBar pathname={pathname} hash={hash} />

      <div className="flex-1">
        <Suspense fallback={<RouteLoadingFallback />}>{renderCurrentRoute()}</Suspense>
      </div>

      <AnimatePresence>
        {statusNotice && (
          <motion.div
            key="status-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="clearday-float-shadow no-print fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex items-center justify-between gap-3 rounded-[14px] border border-[#CFDEEE] bg-[#FFFFFF] p-3.5 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6F6EF] text-[#0F6B4A]"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                  <path d="M3.5 8.5l3 3 6-6.5" />
                </svg>
              </span>
              <p className="text-[13px] font-medium leading-snug text-[#102341]">{statusNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice('')}
              className="inline-flex min-h-[40px] shrink-0 items-center rounded-[10px] bg-[#E4EEF8] px-3.5 text-[13px] font-semibold text-[#1E3E72] transition-colors hover:bg-[#CBD5E1] hover:text-[#102341]"
            >
              Tutup
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Bleed Ocean Footer with Silver Accent */}
      <footer className="nera-footer no-print overflow-hidden border-t border-[#2D5188]/50 pb-24 pt-14 sm:pb-7">
        <div className="mx-auto max-w-[1312px] px-5 md:px-8">
          <div className="grid grid-cols-1 gap-10 border-b border-[#C8D4E3]/20 pb-8 md:grid-cols-12 md:items-start">
            <div className="md:col-span-6">
              <div className="flex items-center gap-3">
                <SiagaLogo variant="dark" className="h-9 w-9" />
                <span
                  className="text-[24px] font-normal tracking-[0.04em] text-[#FFFFFF]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  SiagaKur
                </span>
              </div>
              <p className="mt-3 max-w-md text-[15px] leading-[1.6] text-[#C8D4E3]">
                Pembukuan kas harian UMKM yang bersih, terukur, dan siap diterbitkan menjadi Dossier KUR resmi atas persetujuan pemilik usaha
              </p>
            </div>

            <div className="md:col-span-6 md:flex md:flex-col md:items-end">
              <p className="text-[13px] font-semibold text-[#C8D4E3]">
                Navigasi cepat
              </p>
              <nav aria-label="Navigasi footer" className="mt-4 flex flex-wrap items-center gap-6">
                <AppLink
                  to="/"
                  aria-current={pathname === '/' ? 'page' : undefined}
                  className={`inline-flex min-h-[40px] items-center text-[14px] font-medium transition-colors duration-200 ${
                    pathname === '/'
                      ? 'text-[#FFFFFF]'
                      : 'text-[#C8D4E3] hover:text-[#FFFFFF]'
                  }`}
                >
                  Beranda
                </AppLink>

                {user ? (
                  <>
                    <AppLink
                      to="/masuk"
                      aria-current={pathname === '/masuk' ? 'page' : undefined}
                      className="inline-flex min-h-[40px] items-center text-[14px] font-medium text-[#C8D4E3] transition-colors duration-200 hover:text-[#FFFFFF]"
                    >
                      Ganti Akun
                    </AppLink>

                    <AppLink
                      to={defaultHomeForRole(user.role)}
                      aria-current={pathname.startsWith(defaultHomeForRole(user.role)) ? 'page' : undefined}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#DCE4EE] bg-gradient-to-b from-[#E7EDF5] to-[#C8D4E3] py-1.5 pl-5 pr-2 text-[14px] font-bold text-[#102341] shadow-[0_12px_26px_0_rgba(10,22,43,0.3)] transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98]"
                    >
                      <span>Buka Portal Aktif</span>
                      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#1E3E72] text-[#FFFFFF]">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-3.5 w-3.5"
                        >
                          <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                        </svg>
                      </span>
                    </AppLink>
                  </>
                ) : (
                  <>
                    <AppLink
                      to="/masuk"
                      aria-current={pathname === '/masuk' ? 'page' : undefined}
                      className="inline-flex min-h-[40px] items-center text-[14px] font-medium text-[#C8D4E3] transition-colors duration-200 hover:text-[#FFFFFF]"
                    >
                      Masuk Akun
                    </AppLink>

                    <AppLink
                      to="/daftar"
                      aria-current={pathname === '/daftar' ? 'page' : undefined}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#DCE4EE] bg-gradient-to-b from-[#E7EDF5] to-[#C8D4E3] py-1.5 pl-5 pr-2 text-[14px] font-bold text-[#102341] shadow-[0_12px_26px_0_rgba(10,22,43,0.3)] transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98]"
                    >
                      <span>Daftar UMKM</span>
                      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#1E3E72] text-[#FFFFFF]">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-3.5 w-3.5"
                        >
                          <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                        </svg>
                      </span>
                    </AppLink>
                  </>
                )}
              </nav>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-2 text-[12px] text-[#A9BAD0] sm:flex-row sm:items-center">
            <p>SiagaKur | Pembukuan &amp; Kesiapan KUR UMKM Indonesia</p>
            <p>Kalkulasi rasio cicilan transparan dengan kendali penuh pemilik usaha</p>
          </div>

          <div aria-hidden="true" className="mt-6 select-none overflow-hidden pb-1">
            <p className="nera-display-xxl bg-gradient-to-b from-[#C8D4E3]/25 via-[#C8D4E3]/10 to-transparent bg-clip-text text-center text-transparent">
              SiagaKur
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </MotionConfig>
  );
}
