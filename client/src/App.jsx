import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import AppTopBar from './components/AppTopBar.jsx';
import { AuthProvider, defaultHomeForRole, useAuth } from './context/AuthContext.jsx';
import { AppLink, useRouter } from './lib/router.js';
import AdminPortalPage from './pages/AdminPortalPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import BankPortalPage from './pages/BankPortalPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import PembinaPortalPage from './pages/PembinaPortalPage.jsx';
import UmkmWorkspacePage from './pages/UmkmWorkspacePage.jsx';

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
      <main id="main-workspace" className="mx-auto max-w-[960px] px-5 pb-20 pt-28 text-center">
        <div className="rounded-[24px] border border-[#0B1220]/10 bg-[#FFFFFF] p-10">
          <h1 className="text-[24px] font-medium text-[#0B1220]">Halaman Tidak Ditemukan</h1>
          <p className="mt-2 text-[14px] text-[#5A6475]">
            Alamat yang Anda tuju tidak tersedia di aplikasi SiagaKur.
          </p>
          <AppLink
            to="/"
            className="clearday-btn-primary mt-6 inline-flex h-12 items-center rounded-full px-6 text-[15px] font-medium"
          >
            Kembali ke Beranda
          </AppLink>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFCFE] text-[#0B1220]">
      <AppTopBar pathname={pathname} hash={hash} />

      <div className="flex-1">{renderCurrentRoute()}</div>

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
            className="clearday-float-shadow no-print fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex items-center justify-between gap-3 rounded-[20px] border border-[#176B39]/20 bg-[#FFFFFF] p-3.5 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md"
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
              <p className="text-[13px] font-medium leading-snug text-[#0B1220]">{statusNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice('')}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-[#EEF2F8] px-3.5 text-[13px] font-medium text-[#0B1220] transition-colors hover:bg-[#DCEBFD] hover:text-[#1257E3]"
            >
              Tutup
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="no-print border-t border-[#0B1220]/8 bg-[#FCFCFE] pb-24 pt-8 sm:pb-8">
        <div className="mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center md:px-8">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="clearday-ring-mark inline-block h-6 w-6 shrink-0 rounded-full" />
            <p className="text-[13px] text-[#5A6475]">
              SiagaKur: Pembukuan harian dan pendampingan kesiapan KUR UMKM.
            </p>
          </div>

          <nav aria-label="Navigasi footer" className="flex flex-wrap items-center gap-2.5">
            <AppLink
              to="/"
              aria-current={pathname === '/' ? 'page' : undefined}
              className={`clearday-ease inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 text-[14px] font-medium transition-all duration-200 active:scale-[0.98] ${
                pathname === '/'
                  ? 'border-[#1257E3]/30 bg-[#DCEBFD] text-[#1257E3]'
                  : 'border-[#0B1220]/10 bg-[#FFFFFF] text-[#0B1220] hover:-translate-y-0.5 hover:border-[#1257E3]/35 hover:bg-[#EEF2F8] hover:text-[#1257E3]'
              }`}
            >
              Beranda
            </AppLink>

            {user ? (
              <>
                <AppLink
                  to={defaultHomeForRole(user.role)}
                  aria-current={pathname.startsWith(defaultHomeForRole(user.role)) ? 'page' : undefined}
                  className="clearday-ease wayfarer-arrow-link inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#1257E3] px-5 text-[14px] font-medium text-[#FFFFFF] shadow-[0_10px_20px_-8px_rgba(18,87,227,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0E46B8] active:scale-[0.98]"
                >
                  <span>Buka Portal Aktif</span>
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
                    <path d="M3.5 8h9M8.5 4l4 4-4 4" />
                  </svg>
                </AppLink>

                <AppLink
                  to="/masuk"
                  aria-current={pathname === '/masuk' ? 'page' : undefined}
                  className={`clearday-ease inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 text-[14px] font-medium transition-all duration-200 active:scale-[0.98] ${
                    pathname === '/masuk'
                      ? 'border-[#1257E3]/30 bg-[#DCEBFD] text-[#1257E3]'
                      : 'border-[#0B1220]/10 bg-[#FFFFFF] text-[#0B1220] hover:-translate-y-0.5 hover:border-[#1257E3]/35 hover:bg-[#EEF2F8] hover:text-[#1257E3]'
                  }`}
                >
                  Ganti Akun
                </AppLink>
              </>
            ) : (
              <>
                <AppLink
                  to="/masuk"
                  aria-current={pathname === '/masuk' ? 'page' : undefined}
                  className={`clearday-ease inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 text-[14px] font-medium transition-all duration-200 active:scale-[0.98] ${
                    pathname === '/masuk'
                      ? 'border-[#1257E3] bg-[#1257E3] text-[#FFFFFF] shadow-[0_10px_20px_-8px_rgba(18,87,227,0.4)]'
                      : 'border-[#1257E3]/25 bg-[#DCEBFD]/70 text-[#1257E3] hover:-translate-y-0.5 hover:bg-[#1257E3] hover:text-[#FFFFFF] hover:shadow-[0_10px_20px_-8px_rgba(18,87,227,0.35)]'
                  }`}
                >
                  Masuk Akun
                </AppLink>

                <AppLink
                  to="/daftar"
                  aria-current={pathname === '/daftar' ? 'page' : undefined}
                  className={`clearday-ease wayfarer-arrow-link inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-[14px] font-medium transition-all duration-200 active:scale-[0.98] ${
                    pathname === '/daftar'
                      ? 'bg-[#1257E3] text-[#FFFFFF] shadow-[0_10px_20px_-8px_rgba(18,87,227,0.4)]'
                      : 'bg-[#0B1220] text-[#FFFFFF] hover:-translate-y-0.5 hover:bg-[#1257E3] hover:shadow-[0_10px_20px_-8px_rgba(18,87,227,0.35)]'
                  }`}
                >
                  <span>Daftar UMKM</span>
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
                    <path d="M3.5 8h9M8.5 4l4 4-4 4" />
                  </svg>
                </AppLink>
              </>
            )}
          </nav>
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
