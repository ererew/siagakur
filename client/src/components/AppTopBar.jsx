import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { defaultHomeForRole, useAuth } from '../context/AuthContext.jsx';
import { AppLink, navigateTo } from '../lib/router.js';
import { ROLE_META } from '../utils/formatters.js';
import SiagaLogo from './SiagaLogo.jsx';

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
  const prefersReduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isExpandedOnScroll, setIsExpandedOnScroll] = useState(false);
  const [activeLandingSection, setActiveLandingSection] = useState('beranda');
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const accountWrapRef = useRef(null);
  const accountBtnRef = useRef(null);
  const navPillRef = useRef(null);
  const navRafRef = useRef(0);

  const { scrollY, scrollYProgress } = useScroll();
  const scrollRailScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });
  const rawParallaxY = useTransform(scrollY, [0, 320], [0, 6]);
  const parallaxY = useSpring(rawParallaxY, {
    stiffness: 140,
    damping: 26,
    mass: 0.6,
  });

  const navItems = useMemo(() => getNavItemsForRole(user), [user]);
  const roleMeta = user ? ROLE_META[user.role] || ROLE_META.UMKM_OWNER : null;
  const userInitial = user
    ? String(user.organization_name || user.full_name || 'S')
        .trim()
        .charAt(0)
        .toUpperCase()
    : 'S';

  const isCollapsed = isScrolled && !isExpandedOnScroll && !accountOpen && !menuOpen;

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled((prev) => {
        // Hysteresis dead-zone (56px..116px) prevents mid-scroll scatter/flicker
        if (!prev && y > 116) return true;
        if (prev && y < 56) {
          setIsExpandedOnScroll(false);
          return false;
        }
        return prev;
      });
      if (pathname !== '/') return;
      const caraKerjaEl = document.getElementById('cara-kerja');
      const fiturEl = document.getElementById('fitur');
      const offset = y + 140;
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
    setIsExpandedOnScroll(false);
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

  function handleNavPointerMove(event) {
    if (event.pointerType === 'touch') return;
    const pillEl = navPillRef.current;
    if (!pillEl) return;
    const rect = pillEl.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    cancelAnimationFrame(navRafRef.current);
    navRafRef.current = requestAnimationFrame(() => {
      pillEl.style.setProperty('--nav-x', `${xPct.toFixed(1)}%`);
      pillEl.style.setProperty('--nav-glow-opacity', '1');
    });
  }

  function handleNavPointerLeave() {
    cancelAnimationFrame(navRafRef.current);
    navPillRef.current?.style.setProperty('--nav-glow-opacity', '0');
    if (isScrolled && !accountOpen) {
      setIsExpandedOnScroll(false);
    }
  }

  useEffect(() => () => cancelAnimationFrame(navRafRef.current), []);

  function handleCompactActivate() {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMenuOpen(true);
      return;
    }
    setIsExpandedOnScroll(true);
  }

  return (
    <header className="no-print pointer-events-none sticky top-0 z-40 w-full px-3 pb-1.5 pt-3 sm:px-5 md:px-8">
      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollRailScale }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-[#1E3E72] via-[#5674A3] to-[#C8D4E3]"
      />

      <a
        href="#main-workspace"
        className="clearday-float-shadow pointer-events-auto sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-[10px] focus:bg-[#1E3E72] focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#FFFFFF]"
      >
        Langsung ke konten utama
      </a>

      <motion.div
        ref={navPillRef}
        style={prefersReduced ? undefined : { y: parallaxY }}
        onPointerMove={handleNavPointerMove}
        onMouseEnter={() => {
          if (isScrolled) setIsExpandedOnScroll(true);
        }}
        onPointerLeave={handleNavPointerLeave}
        onFocus={() => {
          if (isScrolled) setIsExpandedOnScroll(true);
        }}
        className={`siaga-liquid-glass-nav pointer-events-auto relative mx-auto flex items-center rounded-full transition-[max-width,height,padding,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isCollapsed
            ? 'siaga-liquid-glass-nav--compact h-[56px] w-full max-w-[56px] justify-center overflow-hidden px-0'
            : isScrolled
              ? 'siaga-liquid-glass-nav--scrolled h-[60px] w-full max-w-[1220px] justify-between px-4 sm:px-5 md:h-[64px] md:px-6'
              : 'h-[62px] w-full max-w-[1264px] justify-between px-4 sm:px-5 md:h-[66px] md:px-6'
        }`}
      >
        <span aria-hidden="true" className="siaga-liquid-glass-specular" />

        {isCollapsed ? (
          <button
            type="button"
            onClick={handleCompactActivate}
            aria-label="Buka navigasi SiagaKur"
            className="relative z-10 inline-flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-[1.06] active:scale-[0.96] motion-reduce:hover:scale-100"
          >
            <SiagaLogo className="h-8 w-8 shrink-0" />
          </button>
        ) : (
          <>
            <AppLink
              to={user ? defaultHomeForRole(user.role) : '/'}
              className="relative z-10 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] pr-1.5 transition-transform duration-200 hover:scale-[1.02] motion-reduce:hover:scale-100 sm:gap-2.5"
            >
              <SiagaLogo className="h-8 w-8 sm:h-9 sm:w-9" />
              <span
                className="text-[22px] font-normal tracking-[0.04em] text-[#102341] md:text-[24px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                SiagaKur
              </span>
              {roleMeta && (
                <span
                  className={`hidden h-6 items-center rounded-md px-2 text-[11px] font-semibold sm:inline-flex ${roleMeta.badgeClass}`}
                >
                  {roleMeta.shortLabel}
                </span>
              )}
            </AppLink>

            <nav
              aria-label="Navigasi utama"
              className="relative z-10 hidden items-center gap-6 lg:flex xl:gap-7"
            >
              {navItems.map((item) => {
                const active = isLinkActive(item.to, pathname, hash, activeLandingSection);
                return (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`siaga-nav-link-clean text-[14px] leading-[1.4] ${
                      active
                        ? 'font-semibold text-[#1E3E72]'
                        : 'font-medium text-[#4F6482]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="app-topbar-underline"
                        aria-hidden="true"
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-x-0 bottom-[6px] h-[2px] rounded-full bg-gradient-to-r from-[#1E3E72] to-[#9FB1C8]"
                      />
                    )}
                  </AppLink>
                );
              })}
            </nav>

            <div className="relative z-10 hidden items-center gap-2.5 lg:flex">
              {!user ? (
                <>
                  <AppLink
                    to="/masuk"
                    className="siaga-glossy-pill inline-flex min-h-[40px] items-center justify-center rounded-[10px] px-4.5 text-[13.5px] font-semibold text-[#102341] transition-all hover:-translate-y-0.5 hover:border-[#9FB1C8] active:scale-[0.98] xl:px-5 xl:text-[14px]"
                  >
                    Masuk Akun
                  </AppLink>
                  <AppLink
                    to="/daftar"
                    className="warm-cta-pill siaga-glossy-btn min-h-[40px] rounded-[10px] py-1.5 pl-4.5 pr-2 text-[13.5px] xl:pl-5 xl:text-[14px]"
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
                    className="clearday-ease inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#CFDEEE] bg-[#FFFFFF]/90 py-1 pl-1.5 pr-3 text-[13.5px] font-semibold text-[#102341] shadow-[0_6px_16px_-10px_rgba(16,35,65,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md transition-all hover:bg-[#E4EEF8]"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-gradient-to-br from-[#1E3E72] to-[#2C5696] text-[12px] font-bold text-[#FFFFFF]"
                    >
                      {userInitial}
                    </span>
                    <span className="max-w-[140px] truncate">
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
                      className={`h-3.5 w-3.5 text-[#4F6482] transition-transform ${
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
                        className="siaga-glossy-card clearday-float-shadow absolute right-0 mt-2.5 w-72 rounded-[16px] p-3"
                      >
                        <div className="border-b border-[#CFDEEE] px-3 pb-3 pt-1">
                          <p className="truncate text-[14px] font-bold text-[#102341]">
                            {user.organization_name || user.full_name}
                          </p>
                          <p className="truncate text-[12px] text-[#4F6482]">{user.email}</p>
                          {roleMeta && (
                            <span
                              className={`mt-2 inline-flex h-6 items-center rounded-md px-2.5 text-[11px] font-medium ${roleMeta.badgeClass}`}
                            >
                              {roleMeta.label}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 space-y-1">
                          <AppLink
                            role="menuitem"
                            to="/"
                            className="flex min-h-[42px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[#102341] hover:bg-[#E4EEF8]"
                          >
                            Beranda &amp; Cara Kerja
                          </AppLink>
                          {user.role === 'UMKM_OWNER' && (
                            <AppLink
                              role="menuitem"
                              to="/workspace/profil"
                              className="flex min-h-[42px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[#102341] hover:bg-[#E4EEF8]"
                            >
                              Profil Usaha &amp; Izin Bank
                            </AppLink>
                          )}
                          <AppLink
                            role="menuitem"
                            to="/masuk"
                            className="flex min-h-[42px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[#1E3E72] hover:bg-[#DCE5F0]"
                          >
                            Ganti Akun
                          </AppLink>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleLogout}
                            className="flex min-h-[42px] w-full items-center rounded-[8px] px-3 text-left text-[14px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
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
              className="siaga-glossy-btn relative z-10 inline-flex h-10 items-center gap-2 rounded-[10px] px-3.5 text-[13.5px] font-semibold text-[#102341] transition-transform active:scale-[0.98] lg:hidden"
            >
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="h-4 w-4">
                <path d="M3.5 5.5h11M3.5 9h11M3.5 12.5h11" />
              </svg>
              <span>Menu</span>
            </button>
          </>
        )}
      </motion.div>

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
            className="siaga-liquid-glass-sheet pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto px-5 pb-8 pt-4 lg:hidden"
          >
            <div>
              <div className="flex h-[60px] items-center justify-between">
                <div className="inline-flex items-center gap-2.5">
                  <SiagaLogo className="h-8 w-8" />
                  <span
                    className="text-[22px] font-normal tracking-[0.04em] text-[#102341]"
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
                  className="siaga-glossy-pill inline-flex h-11 items-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold text-[#102341]"
                >
                  <span>Tutup</span>
                  <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="h-4 w-4">
                    <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
                  </svg>
                </button>
              </div>

              {user && (
                <div className="mt-4 rounded-[14px] border border-[#CFDEEE] bg-[#FFFFFF] p-4">
                  <p className="text-[15px] font-semibold text-[#102341]">
                    {user.organization_name || user.full_name}
                  </p>
                  <p className="text-[13px] text-[#4F6482]">{user.email}</p>
                  {roleMeta && (
                    <span
                      className={`mt-2 inline-flex h-6 items-center rounded-md px-2.5 text-[12px] font-medium ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.label}
                    </span>
                  )}
                </div>
              )}

              <nav aria-label="Menu navigasi ponsel" className="mt-6 flex flex-col divide-y divide-[#CFDEEE]">
                {navItems.map((item) => (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[54px] items-center justify-between px-2 text-[22px] font-normal tracking-[0.03em] text-[#102341] transition-colors hover:text-[#1E3E72]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    <span>{item.label}</span>
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-[#1E3E72]">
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
                    className="clearday-btn-primary inline-flex h-12 w-full items-center justify-center rounded-[10px] px-6 text-[15px] font-semibold"
                  >
                    Masuk Akun
                  </AppLink>
                  <AppLink
                    to="/daftar"
                    onClick={() => setMenuOpen(false)}
                    className="nera-btn-primary h-12 w-full rounded-[10px] px-6 text-[15px]"
                  >
                    Daftar Akun UMKM Baru
                  </AppLink>
                </>
              ) : (
                <>
                  <AppLink
                    to="/masuk"
                    onClick={() => setMenuOpen(false)}
                    className="nera-btn-primary h-12 w-full rounded-[10px] px-6 text-[15px]"
                  >
                    Ganti Akun
                  </AppLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-[#FEE2E2] px-6 text-[15px] font-medium text-[#B91C1C]"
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
