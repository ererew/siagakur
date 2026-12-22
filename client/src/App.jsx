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
          <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[#0F172A]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="mt-2 text-[15px] text-[#475569]">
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
    <div className="flex min-h-screen flex-col bg-[#FFFFFF] text-[#0F172A]">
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
            className="clearday-float-shadow no-print fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex items-center justify-between gap-3 rounded-[14px] border border-[#DCE4F0] bg-[#FFFFFF] p-3.5 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DFF5E4] text-[#176B39]"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                  <path d="M3.5 8.5l3 3 6-6.5" />
                </svg>
              </span>
              <p className="text-[13px] font-medium leading-snug text-[#0F172A]">{statusNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice('')}
              className="inline-flex min-h-[40px] shrink-0 items-center rounded-[10px] bg-[#E8F1FF] px-3.5 text-[13px] font-semibold text-[#1249B8] transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
            >
              Tutup
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Bleed Dark Navy Footer (#0B1328, measured nerafinance.id-DESIGN.md) */}
      <footer className="nera-footer no-print overflow-hidden pb-24 pt-14 sm:pb-7">
        <div className="mx-auto max-w-[1312px] px-5 md:px-8">
          <div className="grid grid-cols-1 gap-10 border-b border-[#F8FAFC]/10 pb-8 md:grid-cols-12 md:items-start">
            <div className="md:col-span-6">
              <div className="flex items-center gap-3">
                <SiagaLogo variant="dark" className="h-9 w-9" />
                <span
                  className="text-[24px] font-bold tracking-[-0.03em] text-[#F8FAFC]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  SiagaKur
                </span>
              </div>
              <p className="mt-3 max-w-md text-[15px] leading-[1.6] text-[#DBEAFE]">
                Pembukuan kas harian UMKM yang bersih, terukur, dan siap diterbitkan menjadi Dossier KUR resmi atas persetujuan pemilik usaha
              </p>
            </div>

            <div className="md:col-span-6 md:flex md:flex-col md:items-end">
              <p className="text-[13px] font-semibold text-[#BFDBFE]">
                Navigasi cepat
              </p>
              <nav aria-label="Navigasi footer" className="mt-4 flex flex-wrap items-center gap-6">
                <AppLink
                  to="/"
                  aria-current={pathname === '/' ? 'page' : undefined}
                  className={`inline-flex min-h-[40px] items-center text-[14px] font-medium transition-colors duration-200 ${
                    pathname === '/'
                      ? 'text-[#93C5FD]'
                      : 'text-[#F8FAFC] hover:text-[#93C5FD]'
                  }`}
                >
                  Beranda
                </AppLink>

                {user ? (
                  <>
                    <AppLink
                      to="/masuk"
                      aria-current={pathname === '/masuk' ? 'page' : undefined}
                      className="inline-flex min-h-[40px] items-center text-[14px] font-medium text-[#F8FAFC] transition-colors duration-200 hover:text-[#93C5FD]"
                    >
                      Ganti Akun
                    </AppLink>

                    <AppLink
                      to={defaultHomeForRole(user.role)}
                      aria-current={pathname.startsWith(defaultHomeForRole(user.role)) ? 'page' : undefined}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#FFFFFF] bg-[#FFFFFF] py-1.5 pl-5 pr-2 text-[14px] font-bold text-[#1249B8] shadow-[0_12px_26px_0_rgba(15,23,42,0.12)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#F4F7FC] active:scale-[0.98]"
                    >
                      <span>Buka Portal Aktif</span>
                      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#E8F1FF] text-[#2563EB]">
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
                      className="inline-flex min-h-[40px] items-center text-[14px] font-medium text-[#F8FAFC] transition-colors duration-200 hover:text-[#93C5FD]"
                    >
                      Masuk Akun
                    </AppLink>

                    <AppLink
                      to="/daftar"
                      aria-current={pathname === '/daftar' ? 'page' : undefined}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#FFFFFF] bg-[#FFFFFF] py-1.5 pl-5 pr-2 text-[14px] font-bold text-[#1249B8] shadow-[0_12px_26px_0_rgba(15,23,42,0.12)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#F4F7FC] active:scale-[0.98]"
                    >
                      <span>Daftar UMKM</span>
                      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#E8F1FF] text-[#2563EB]">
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

          <div className="mt-6 flex flex-col items-start justify-between gap-2 text-[12px] text-[#94A3B8] sm:flex-row sm:items-center">
            <p>SiagaKur | Pembukuan &amp; Kesiapan KUR UMKM Indonesia</p>
            <p>Kalkulasi rasio cicilan transparan dengan kendali penuh pemilik usaha</p>
          </div>

          <div aria-hidden="true" className="mt-6 select-none overflow-hidden pb-1">
            <p className="nera-display-xxl bg-gradient-to-b from-[#F8FAFC]/18 via-[#F8FAFC]/8 to-transparent bg-clip-text text-center text-transparent">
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
