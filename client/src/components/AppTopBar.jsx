import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { defaultHomeForRole, useAuth } from '../context/AuthContext.jsx';
import { AppLink, navigateTo } from '../lib/router.js';
import { ROLE_META } from '../utils/formatters.js';

function getNavItemsForRole(user) {
  if (!user) {
    return [
      { to: '/', label: 'Beranda' },
      { to: '/#fitur', label: 'Fitur' },
      { to: '/#cara-kerja', label: 'Cara Kerja' },
    ];
  }

  if (user.role === 'PEMBINA_UMKM') {
    return [
      { to: '/pembina', label: 'Persebaran Wilayah' },
      { to: '/pembina/prioritas', label: 'Prioritas Binaan' },
      { to: '/pembina/aktivitas', label: 'Monitoring Aktivitas' },
    ];
  }

  if (user.role === 'BANK_ANALYST') {
    return [
      { to: '/bank', label: 'Pengajuan KUR' },
      { to: '/pembina', label: 'Statistik Wilayah' },
    ];
  }

  if (user.role === 'SUPER_ADMIN') {
    return [
      { to: '/admin', label: 'Portal Admin' },
      { to: '/pembina', label: 'Pembina' },
      { to: '/bank', label: 'Mitra Bank' },
      { to: '/workspace', label: 'Workspace UMKM' },
      { to: '/admin/pengguna', label: 'Pengguna' },
      { to: '/admin/sistem', label: 'Sistem' },
    ];
  }

  return [
    { to: '/workspace', label: 'Workspace KUR' },
    { to: '/workspace/laporan', label: 'Laba Rugi & Pajak' },
    { to: '/workspace/profil', label: 'Profil & Izin Bank' },
  ];
}

function isLinkActive(itemTo, pathname, hash, activeLandingSection) {
  if (pathname === '/') {
    if (itemTo === '/#fitur') {
      return activeLandingSection === 'fitur' || hash === '#fitur';
    }
    if (itemTo === '/#cara-kerja') {
      return activeLandingSection === 'cara-kerja' || hash === '#cara-kerja';
    }
    if (itemTo === '/') {
      return (
        activeLandingSection === 'beranda' &&
        hash !== '#fitur' &&
        hash !== '#cara-kerja'
      );
    }
  }
  return pathname === itemTo;
}

export default function AppTopBar({ pathname, hash }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeLandingSection, setActiveLandingSection] = useState('beranda');
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const accountWrapRef = useRef(null);
  const accountBtnRef = useRef(null);

  const { scrollYProgress } = useScroll();
  const scrollRailScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const navItems = useMemo(() => getNavItemsForRole(user), [user]);
  const roleMeta = user ? ROLE_META[user.role] || ROLE_META.UMKM_OWNER : null;
  const userInitial = user
    ? String(user.organization_name || user.full_name || 'S')
        .trim()
        .charAt(0)
        .toUpperCase()
    : 'S';

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
      if (pathname !== '/') return;
      const caraKerjaEl = document.getElementById('cara-kerja');
      const fiturEl = document.getElementById('fitur');
      const offset = window.scrollY + 140;
      if (caraKerjaEl && offset >= caraKerjaEl.offsetTop) {
        setActiveLandingSection('cara-kerja');
      } else if (fiturEl && offset >= fiturEl.offsetTop) {
        setActiveLandingSection('fitur');
      } else {
        setActiveLandingSection('beranda');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!accountOpen) return undefined;

    function handlePointerDown(event) {
      if (accountWrapRef.current && !accountWrapRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        accountBtnRef.current?.focus();
      }
    }

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountOpen]);

  function handleLogout() {
    setAccountOpen(false);
    setMenuOpen(false);
    logout();
    navigateTo('/');
  }

  return (
    <header className="siaga-glossy-nav no-print sticky top-0 z-40 w-full transition-shadow duration-200">
      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollRailScale }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-[#2563EB]"
      />

      <a
        href="#main-workspace"
        className="clearday-float-shadow sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-full focus:bg-[#FFFFFF] focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0F172A]"
      >
        Langsung ke konten utama
      </a>

      <div
        className={`w-full transition-shadow duration-200 ${
          isScrolled ? 'shadow-[0_1px_0_0_rgba(22,19,41,0.06),0_10px_28px_-18px_rgba(15,23,42,0.14)]' : 'shadow-[0_1px_0_0_rgba(22,19,41,0.05)]'
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1312px] items-center justify-between px-4 sm:px-6 md:h-[72px] md:px-8">
          <AppLink
            to={user ? defaultHomeForRole(user.role) : '/'}
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full pr-2"
          >
            <span aria-hidden="true" className="clearday-ring-mark inline-block h-6 w-6 shrink-0 rounded-full" />
            <span
              className="text-[21px] font-bold tracking-[-0.03em] text-[#0F172A] md:text-[23px]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SiagaKur
            </span>
            {roleMeta && (
              <span
                className={`hidden h-6 items-center rounded-full px-2.5 text-[12px] font-medium sm:inline-flex ${roleMeta.badgeClass}`}
              >
                {roleMeta.shortLabel}
              </span>
            )}
          </AppLink>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = isLinkActive(item.to, pathname, hash, activeLandingSection);
              return (
                <AppLink
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`clearday-ease relative inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] leading-[1.5] font-normal transition-all duration-200 hover:scale-[1.06] motion-reduce:hover:scale-100 ${
                    active ? 'text-[#1249B8]' : 'text-[#0F172A] hover:text-[#2563EB]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="app-topbar-active"
                      aria-hidden="true"
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="siaga-glossy-pill absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </AppLink>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            {!user ? (
              <>
                <AppLink
                  to="/masuk"
                  className="siaga-glossy-pill inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-[14px] font-semibold text-[#1249B8] transition-all hover:-translate-y-0.5 hover:border-[#2563EB]/45 active:scale-[0.97]"
                >
                  Masuk Akun
                </AppLink>
                <AppLink
                  to="/daftar"
                  className="warm-cta-pill siaga-glossy-btn min-h-[44px] py-1.5 pl-5 pr-2 text-[14px]"
                >
                  <span>Daftar UMKM</span>
                  <span aria-hidden="true" className="warm-cta-pill-icon">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
                    </svg>
                  </span>
                </AppLink>
              </>
            ) : (
              <div ref={accountWrapRef} className="relative">
                <button
                  ref={accountBtnRef}
                  type="button"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="clearday-ease inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[#DCE4F0] bg-[#FFFFFF] py-1 pl-1.5 pr-3.5 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F7FC]"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0F172A] text-[13px] font-bold text-[#FFFFFF]"
                  >
                    {userInitial}
                  </span>
                  <span className="max-w-[150px] truncate">
                    {user.organization_name || user.full_name}
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`h-3.5 w-3.5 text-[#475569] transition-transform ${
                      accountOpen ? 'rotate-180' : ''
                    }`}
                  >
                    <path d="M4 6.5l4 4 4-4" />
                  </svg>
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      role="menu"
                      aria-label="Menu akun pengguna"
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18 }}
                      className="siaga-glossy-card clearday-float-shadow absolute right-0 mt-2 w-72 rounded-[20px] p-3"
                    >
                      <div className="border-b border-[#DCE4F0] px-3 pb-3 pt-1">
                        <p className="truncate text-[14px] font-bold text-[#0F172A]">
                          {user.organization_name || user.full_name}
                        </p>
                        <p className="truncate text-[12px] text-[#475569]">{user.email}</p>
                        {roleMeta && (
                          <span
                            className={`mt-2 inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium ${roleMeta.badgeClass}`}
                          >
                            {roleMeta.label}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 space-y-1">
                        <AppLink
                          role="menuitem"
                          to="/"
                          className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[#0F172A] hover:bg-[#F4F7FC]"
                        >
                          Beranda &amp; Cara Kerja
                        </AppLink>
                        {user.role === 'UMKM_OWNER' && (
                          <AppLink
                            role="menuitem"
                            to="/workspace/profil"
                            className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[#0F172A] hover:bg-[#F4F7FC]"
                          >
                            Profil Usaha &amp; Izin Bank
                          </AppLink>
                        )}
                        <AppLink
                          role="menuitem"
                          to="/masuk"
                          className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[#1249B8] hover:bg-[#E8F1FF]"
                        >
                          Ganti Akun
                        </AppLink>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-[14px] font-medium text-[#C5221F] hover:bg-[#FDE7E5]"
                        >
                          Keluar Akun
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="siagakur-mobile-menu"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F172A] pl-2 pr-4 text-[14px] font-medium text-[#FFFFFF] hover:bg-[#1D4ED8] lg:hidden"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFFFF] text-[#0F172A]"
            >
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
                <path d="M3.5 5.5h11M3.5 9h11M3.5 12.5h11" />
              </svg>
            </span>
            <span>Menu</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="siagakur-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi SiagaKur"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#FFFFFF] px-5 pb-8 pt-4 lg:hidden"
          >
            <div>
              <div className="flex h-[60px] items-center justify-between">
                <div className="inline-flex items-center gap-2.5">
                  <span aria-hidden="true" className="clearday-ring-mark inline-block h-6 w-6 rounded-full" />
                  <span
                    className="text-[21px] font-bold tracking-[-0.03em] text-[#0F172A]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    SiagaKur
                  </span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    menuBtnRef.current?.focus();
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#F4F7FC] px-4 text-[14px] font-medium text-[#0F172A]"
                >
                  <span>Tutup</span>
                  <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
                    <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
                  </svg>
                </button>
              </div>

              {user && (
                <div className="mt-4 rounded-[14px] border border-[#DCE4F0] bg-[#F4F7FC] p-4">
                  <p className="text-[15px] font-semibold text-[#0F172A]">
                    {user.organization_name || user.full_name}
                  </p>
                  <p className="text-[13px] text-[#475569]">{user.email}</p>
                  {roleMeta && (
                    <span
                      className={`mt-2 inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.label}
                    </span>
                  )}
                </div>
              )}

              <nav aria-label="Menu navigasi ponsel" className="mt-6 flex flex-col divide-y divide-[#DCE4F0]">
                {navItems.map((item) => (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[54px] items-center justify-between px-2 text-[20px] font-bold tracking-[-0.02em] text-[#0F172A] hover:bg-[#F4F7FC]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    <span>{item.label}</span>
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-[#2563EB]">
                      <path d="M5 10h10M11 6l4 4-4 4" />
                    </svg>
                  </AppLink>
                ))}
              </nav>
            </div>

            <div className="mt-8 space-y-2.5">
              {!user ? (
                <>
                  <AppLink
                    to="/masuk"
                    onClick={() => setMenuOpen(false)}
                    className="clearday-btn-primary inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-[15px] font-semibold"
                  >
                    Masuk Akun
                  </AppLink>
                  <AppLink
                    to="/daftar"
                    onClick={() => setMenuOpen(false)}
                    className="nera-btn-primary h-12 w-full px-6 text-[15px]"
                  >
                    Daftar Akun UMKM Baru
                  </AppLink>
                </>
              ) : (
                <>
                  <AppLink
                    to="/masuk"
                    onClick={() => setMenuOpen(false)}
                    className="nera-btn-primary h-12 w-full px-6 text-[15px]"
                  >
                    Ganti Akun
                  </AppLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#FDE7E5] px-6 text-[15px] font-medium text-[#C5221F]"
                  >
                    Keluar Akun
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
