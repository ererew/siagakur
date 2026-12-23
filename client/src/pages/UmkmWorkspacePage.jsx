import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { annotate } from 'rough-notation';
import {
  approveProposal,
  createUmkmProfile,
  getHealth,
  getTransactions,
  getUmkmProfiles,
  getUmkmSummary,
  runAgentAudit,
  updateTransaction,
  updateUmkmSettings,
} from '../api/client.js';
import AgentHitlPanel from '../components/AgentHitlPanel.jsx';
import BankDossierCard from '../components/BankDossierCard.jsx';
import InteractiveTiltCard from '../components/InteractiveTiltCard.jsx';
import KurSimulationPanel from '../components/KurSimulationPanel.jsx';
import QuickBookkeepingPanel from '../components/QuickBookkeepingPanel.jsx';
import ScrollFadeUp from '../components/ScrollFadeUp.jsx';
import SiagaAssistantWidget from '../components/SiagaAssistantWidget.jsx';
import WorkspaceSkeleton from '../components/WorkspaceSkeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AppLink, navigateTo } from '../lib/router.js';
import {
  BANK_REVIEW_META,
  TX_TYPE_META,
  formatDateTimeId,
  formatIdr,
  formatIdrParts,
  formatPercent,
} from '../utils/formatters.js';

gsap.registerPlugin(ScrollTrigger);

const SEED_BUSINESS_NAMES = new Set([
  'Dapur Katering Ibu Sari',
  'Toko Sembako Berkah Jaya',
  'Galeri Tenun & Batik Priangan',
  'Kedai Kopi & Kudapan Braga',
  'Warung Harian Mekar Baru',
]);

const DISTRICTS = ['Coblong', 'Buahbatu', 'Lengkong', 'Cicendo', 'Sukajadi'];
const TENOR_OPTIONS = [12, 18, 24, 36, 48, 60];

function CleardayFigure({ value, toneClass = 'text-[#EEF1F6]' }) {
  const parts = formatIdrParts(value);
  return (
    <span className={`inline-flex items-start font-semibold tracking-[-0.03em] tabular-nums ${toneClass}`}>
      {parts.sign && <span className="mr-0.5 text-[24px] leading-[1.1] sm:text-[26px]">{parts.sign}</span>}
      <span className="mr-1 mt-0.5 text-[14px] font-semibold leading-none">{parts.currency}</span>
      <span className="text-[24px] leading-[1.1] sm:text-[26px]">{parts.amount}</span>
    </span>
  );
}

function getActiveSubTab(pathname) {
  if (pathname === '/workspace/laporan') return 'LAPORAN';
  if (pathname === '/workspace/profil') return 'PROFIL';
  return 'WORKSPACE';
}

export default function UmkmWorkspacePage({ pathname, onNotify }) {
  const { user, userProfiles, authLoading } = useAuth();
  const activeTab = getActiveSubTab(pathname);
  const canAccessWorkspace = Boolean(
    user && (user.role === 'UMKM_OWNER' || user.role === 'SUPER_ADMIN')
  );

  const [profiles, setProfiles] = useState([]);
  const [activeUmkmId, setActiveUmkmId] = useState(() =>
    userProfiles && userProfiles.length > 0 ? Number(userProfiles[0].id) : 1
  );
  const [health, setHealth] = useState(null);
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [simPlafon, setSimPlafon] = useState(25000000);
  const [simTenor, setSimTenor] = useState(24);

  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState('');

  // Modal buat profil baru
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [newBusinessName, setNewBusinessName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newSector, setNewSector] = useState('');
  const [newDistrict, setNewDistrict] = useState('Coblong');
  const [newTargetPlafon, setNewTargetPlafon] = useState('20000000');
  const [newTargetTenor, setNewTargetTenor] = useState('24');

  // Form pengaturan profil & bank consent
  const [settingsDraft, setSettingsDraft] = useState(null);

  const accentRef = useRef(null);
  const newProfileBtnRef = useRef(null);
  const businessNameInputRef = useRef(null);
  const simRequestIdRef = useRef(0);
  const workspaceGridRef = useRef(null);
  const hasAnimatedGridRef = useRef(false);

  useEffect(() => {
    if (user?.role === 'UMKM_OWNER' && userProfiles && userProfiles.length > 0) {
      const allowedIds = userProfiles.map((p) => Number(p.id));
      if (!allowedIds.includes(Number(activeUmkmId))) {
        setActiveUmkmId(allowedIds[0]);
      }
    }
  }, [user, userProfiles, activeUmkmId]);

  const loadWorkspace = useCallback(
    async (targetUmkmId, plafonOverride = null, tenorOverride = null) => {
      const fetchAll = !user || user.role === 'SUPER_ADMIN';
      const [healthData, profilesData] = await Promise.all([
        getHealth(),
        getUmkmProfiles({ all: fetchAll }),
      ]);

      const availableProfiles = profilesData.profiles || [];
      setHealth(healthData);
      setProfiles(availableProfiles);

      let effectiveId = targetUmkmId;
      if (
        availableProfiles.length > 0 &&
        !availableProfiles.some((item) => Number(item.id) === Number(targetUmkmId))
      ) {
        effectiveId = Number(availableProfiles[0].id);
        setActiveUmkmId(effectiveId);
      }

      const [summaryData, txData] = await Promise.all([
        getUmkmSummary(effectiveId, {
          plafon: plafonOverride ?? undefined,
          tenor: tenorOverride ?? undefined,
        }),
        getTransactions({ umkmId: effectiveId }),
      ]);

      setSummary(summaryData);
      setTransactions(txData.transactions || []);

      if (summaryData?.profile) {
        setSettingsDraft({
          business_name: summaryData.profile.business_name || '',
          owner_name: summaryData.profile.owner_name || '',
          sector: summaryData.profile.sector || '',
          district: summaryData.profile.district || 'Coblong',
          address: summaryData.profile.address || '',
          phone: summaryData.profile.phone || '',
          taxpayer_type: summaryData.profile.taxpayer_type || 'ORANG_PRIBADI',
          has_nib: Boolean(summaryData.profile.has_nib),
          has_pirt: Boolean(summaryData.profile.has_pirt),
          has_halal: Boolean(summaryData.profile.has_halal),
          bank_consent: Boolean(summaryData.profile.bank_consent),
          target_plafon: String(Math.round(Number(summaryData.profile.target_plafon || 20000000))),
          target_tenor: String(summaryData.profile.target_tenor || 24),
        });
      }

      if (plafonOverride === null && summaryData?.profile?.target_plafon) {
        setSimPlafon(Number(summaryData.profile.target_plafon));
      }
      if (tenorOverride === null && summaryData?.profile?.target_tenor) {
        setSimTenor(Number(summaryData.profile.target_tenor));
      }

      return summaryData;
    },
    [user]
  );

  useEffect(() => {
    if (!authLoading && !user) {
      onNotify?.('Silakan masuk terlebih dahulu untuk mengakses workspace UMKM.');
      navigateTo('/masuk', { replace: true });
    }
  }, [authLoading, user, onNotify]);

  useEffect(() => {
    if (authLoading || !canAccessWorkspace) return undefined;
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        await loadWorkspace(activeUmkmId, null, null);
      } catch (err) {
        if (active) {
          setHealth((prev) => prev || { status: 'error', db: 'disconnected', groq_configured: false });
          setError(err.message || 'Gagal memuat workspace UMKM.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, canAccessWorkspace, activeUmkmId, loadWorkspace]);

  useEffect(() => {
    const el = accentRef.current;
    if (!el) return undefined;

    let cancelled = false;
    let annotation = null;
    let resizeTimer = null;

    const mountAnnotation = (shouldAnimate) => {
      if (cancelled || !accentRef.current) return;
      annotation?.remove();
      const prefersReducedMotion =
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
      annotation = annotate(accentRef.current, {
        type: 'underline',
        color: '#8FB4E3',
        strokeWidth: 2,
        iterations: 1,
        padding: [0, 0, 2, 0],
        animate: shouldAnimate && !prefersReducedMotion,
        animationDuration: 600,
      });
      annotation.show();
      document
        .querySelectorAll('svg.rough-annotation')
        .forEach((svg) => svg.setAttribute('aria-hidden', 'true'));
    };

    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => mountAnnotation(false), 120);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => mountAnnotation(true));
    } else {
      mountAnnotation(true);
    }

    window.addEventListener('resize', handleResize);
    return () => {
      cancelled = true;
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      annotation?.remove();
    };
  }, []);

  useEffect(() => {
    if (!summary || hasAnimatedGridRef.current || !workspaceGridRef.current || activeTab !== 'WORKSPACE') {
      return undefined;
    }
    hasAnimatedGridRef.current = true;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap-above]', {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }, workspaceGridRef);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [summary, activeTab]);

  useEffect(() => {
    if (!createOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => businessNameInputRef.current?.focus(), 30);

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setCreateOpen(false);
        setFormError('');
        newProfileBtnRef.current?.focus();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [createOpen]);

  function handleSelectProfile(nextId) {
    const parsedId = Number(nextId);
    if (!parsedId || parsedId === activeUmkmId) return;
    simRequestIdRef.current += 1;
    setSimulating(false);
    setError('');
    const chosen = profiles.find((item) => Number(item.id) === parsedId);
    if (chosen) {
      setSimPlafon(Number(chosen.target_plafon));
      setSimTenor(Number(chosen.target_tenor));
      onNotify?.(`Menampilkan workspace pembukuan ${chosen.business_name}.`);
    }
    setActiveUmkmId(parsedId);
  }

  async function handleSubmitNewProfile(event) {
    event.preventDefault();
    setFormError('');
    const trimmedBus = newBusinessName.trim();
    const trimmedOwn = newOwnerName.trim();
    const trimmedSec = newSector.trim();
    const parsedPlafon = Number(newTargetPlafon);
    const parsedTenor = Number.parseInt(newTargetTenor, 10);

    if (!trimmedBus || !trimmedOwn || !trimmedSec) {
      setFormError('Nama usaha, nama pemilik, dan sektor usaha wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedPlafon) || parsedPlafon <= 0) {
      setFormError('Target plafon KUR harus lebih besar dari Rp 0.');
      return;
    }

    setCreatingProfile(true);
    try {
      const result = await createUmkmProfile({
        business_name: trimmedBus,
        owner_name: trimmedOwn,
        sector: trimmedSec,
        district: newDistrict,
        target_plafon: parsedPlafon,
        target_tenor: parsedTenor,
      });
      const created = result.profile;
      simRequestIdRef.current += 1;
      setSimPlafon(Number(created.target_plafon));
      setSimTenor(Number(created.target_tenor));
      setProfiles((prev) => [...prev, created]);
      setActiveUmkmId(Number(created.id));
      setCreateOpen(false);
      onNotify?.(`Profil usaha "${created.business_name}" berhasil ditambahkan dan diaktifkan.`);
    } catch (err) {
      setFormError(err.message || 'Gagal membuat profil usaha baru.');
    } finally {
      setCreatingProfile(false);
    }
  }

  async function handleSimulationChange(nextPlafon, nextTenor) {
    setSimPlafon(nextPlafon);
    setSimTenor(nextTenor);
    const requestId = ++simRequestIdRef.current;
    setSimulating(true);
    setError('');

    try {
      const updatedSummary = await getUmkmSummary(activeUmkmId, {
        plafon: nextPlafon,
        tenor: nextTenor,
      });
      if (requestId === simRequestIdRef.current) {
        setSummary(updatedSummary);
      }
    } catch (err) {
      if (requestId === simRequestIdRef.current) {
        setError(err.message || 'Gagal menghitung simulasi KUR.');
      }
    } finally {
      if (requestId === simRequestIdRef.current) {
        setSimulating(false);
      }
    }
  }

  async function handleTransactionCreated(rawText) {
    await loadWorkspace(activeUmkmId, simPlafon, simTenor);
    onNotify?.(`Transaksi "${rawText}" berhasil disimpan ke pembukuan.`);
  }

  async function handleReclassifyTransaction(txId, payload) {
    await updateTransaction(txId, payload);
    await loadWorkspace(activeUmkmId, simPlafon, simTenor);
    onNotify?.(`Transaksi #${txId} selesai diverifikasi dan skor KUR Anda telah diperbarui.`);
  }

  async function handleRunAudit() {
    setAuditing(true);
    setError('');
    try {
      const auditResult = await runAgentAudit({
        umkmId: activeUmkmId,
        requestedPlafon: simPlafon,
        requestedTenor: simTenor,
      });
      await loadWorkspace(activeUmkmId, simPlafon, simTenor);
      onNotify?.(
        `Proposal audit #${auditResult.proposal.id} siap ditinjau dan menunggu persetujuan Anda.`
      );
    } catch (err) {
      setError(err.message || 'Gagal menjalankan audit kelayakan KUR.');
    } finally {
      setAuditing(false);
    }
  }

  async function handleApproveProposal(proposalId, { requestedPlafon, requestedTenor }) {
    setApproving(true);
    setError('');
    try {
      const approved = await approveProposal(proposalId, {
        requestedPlafon,
        requestedTenor,
      });
      setSimPlafon(Number(approved.proposal.requested_plafon));
      setSimTenor(Number(approved.proposal.requested_tenor));
      await loadWorkspace(
        activeUmkmId,
        Number(approved.proposal.requested_plafon),
        Number(approved.proposal.requested_tenor)
      );
      onNotify?.(`Proposal #${proposalId} disetujui. Dossier KUR Siap-Bank kini terbuka.`);
    } catch (err) {
      setError(err.message || 'Gagal menyetujui proposal KUR.');
    } finally {
      setApproving(false);
    }
  }

  async function handleSaveSettings(event) {
    event.preventDefault();
    if (!settingsDraft) return;
    setSavingSettings(true);
    setError('');
    try {
      await updateUmkmSettings(activeUmkmId, {
        ...settingsDraft,
        target_plafon: Number(settingsDraft.target_plafon),
        target_tenor: Number.parseInt(settingsDraft.target_tenor, 10),
      });
      setSimPlafon(Number(settingsDraft.target_plafon));
      setSimTenor(Number.parseInt(settingsDraft.target_tenor, 10));
      await loadWorkspace(
        activeUmkmId,
        Number(settingsDraft.target_plafon),
        Number.parseInt(settingsDraft.target_tenor, 10)
      );
      onNotify?.('Profil usaha, kelengkapan legalitas, dan pengaturan izin bank berhasil disimpan.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengaturan profil UMKM.');
    } finally {
      setSavingSettings(false);
    }
  }

  function handleActionClick(action) {
    if (action.target_tab === 'PROFIL') {
      navigateTo('/workspace/profil');
      return;
    }
    if (activeTab !== 'WORKSPACE') {
      navigateTo(`/workspace${action.target_anchor || ''}`);
      return;
    }
    if (action.target_anchor) {
      const target = document.querySelector(action.target_anchor);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const profile = summary?.profile;
  const evaluation = summary?.evaluation;
  const isApiChecking = !health || health.status === 'checking';
  const isApiOk = health?.status === 'ok' && health?.db === 'connected';
  const aiMode = health?.groq_configured ? 'GROQ' : 'RULE_FALLBACK';
  const isSeedProfile = Boolean(profile && SEED_BUSINESS_NAMES.has(profile.business_name));

  const metrics = [
    {
      label: 'Total Omzet Tercatat',
      value: evaluation?.total_income,
      note: evaluation ? `${evaluation.months_recorded} bulan pembukuan` : 'Memuat data',
      toneClass: 'text-[#EEF1F6]',
    },
    {
      label: 'Beban Operasional Usaha',
      value: evaluation?.total_expense,
      note: 'Terpisah dari pengeluaran pribadi',
      toneClass: 'text-[#EEF1F6]',
    },
    {
      label: 'Pengeluaran Pribadi (Prive)',
      value: evaluation?.total_prive,
      note:
        evaluation && Number(evaluation.unreviewed_flagged_count) > 0
          ? `${evaluation.unreviewed_flagged_count} item perlu ditinjau`
          : 'Seluruh item telah ditinjau',
      toneClass:
        evaluation && Number(evaluation.unreviewed_flagged_count) > 0
          ? 'text-[#FCA5A5]'
          : 'text-[#EEF1F6]',
    },
    {
      label: 'Rata-rata Laba Bersih / Bulan',
      value: evaluation?.monthly_net_profit,
      note: 'Basis perhitungan rasio cicilan (DSR)',
      toneClass: 'text-[#8FB4E3]',
    },
  ];

  const monthlyTrends = summary?.monthly_trends || [];
  const maxTrendIncome = Math.max(
    1,
    ...monthlyTrends.map((m) => Math.max(Number(m.income || 0), Number(m.expense || 0)))
  );
  const bankReviewMeta = summary?.bank_review
    ? BANK_REVIEW_META[summary.bank_review.status] || BANK_REVIEW_META.MENUNGGU_REVIEW
    : null;

  if (authLoading) {
    return (
      <main id="main-workspace" className="mx-auto max-w-[1312px] px-5 pb-20 pt-8 md:px-8 md:pt-10">
        <WorkspaceSkeleton />
      </main>
    );
  }

  if (!user || !canAccessWorkspace) {
    return (
      <main id="main-workspace" className="mx-auto max-w-[960px] px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 text-center sm:p-8">
          <h1 className="text-[28px] font-normal tracking-[0.025em] text-[#EEF1F6]">
            Login Diperlukan untuk Workspace UMKM
          </h1>
          <p className="mx-auto mt-2.5 max-w-[60ch] text-[14px] leading-relaxed text-[#8793A8]">
            Masuk menggunakan akun Pemilik UMKM (atau Super Admin) untuk mencatat pembukuan,
            meninjau persetujuan berkas, dan mengelola izin akses bank.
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
      {/* Header & SQL Status */}
      <div id="top-dashboard" className="no-print flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="siaga-page-h1">
            Pembukuan dan Simulasi{' '}
            <span ref={accentRef} className="inline-block whitespace-nowrap text-[#8FB4E3]">
              KUR UMKM
            </span>
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-[15px] leading-relaxed text-[#8793A8] sm:text-[16px]">
            Catat kas harian, tinjau transaksi pribadi, dan siapkan berkas pengajuan KUR Anda
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 md:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ${
                isApiChecking
                  ? 'bg-[#16294A] text-[#8793A8] ring-1 ring-[#27406B]'
                  : isApiOk
                    ? 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30'
                    : 'bg-[#3D1522] text-[#FCA5A5] ring-1 ring-[#FCA5A5]/30'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isApiChecking
                    ? 'bg-[#8793A8]'
                    : isApiOk
                      ? 'bg-[#6EE7B7]'
                      : 'bg-[#FCA5A5]'
                }`}
              />
              {isApiChecking
                ? 'Menghubungkan...'
                : isApiOk
                  ? 'Sistem Terhubung'
                  : 'Koneksi Terputus'}
            </span>

            <span
              className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-medium ${
                aiMode === 'GROQ'
                  ? 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30'
                  : 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/30'
              }`}
            >
              {aiMode === 'GROQ' ? 'AI Aktif' : 'Mode: Otomatis'}
            </span>
          </div>

          <details className="text-[12px] text-[#8793A8]">
            <summary className="inline-flex items-center font-medium text-[#8793A8] hover:text-[#EEF1F6]">
              Detail Teknis
            </summary>
            <p className="mt-1 rounded-[10px] border border-[#27406B] bg-[#16294A] px-3 py-1.5 font-mono text-[12px] text-[#8793A8]">
              Database: PostgreSQL ({health?.db || 'unknown'}) | Parser: {aiMode}
            </p>
          </details>
        </div>
      </div>

      {/* Profile Context & Switcher Bar */}
      <ScrollFadeUp delay={0.03}>
      <section
        aria-label="Konteks profil UMKM aktif"
        className="siaga-glossy-card no-print mt-6 flex flex-col gap-4 rounded-[20px] p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-[18px] font-semibold tracking-[-0.015em] text-[#EEF1F6]">
              {profile?.business_name || 'Memuat profil usaha...'}
            </p>
            {profile?.bank_consent && (
              <span className="inline-flex h-6 items-center rounded-full bg-[#0D3B2E] px-2.5 text-[12px] font-medium text-[#6EE7B7] ring-1 ring-[#34D399]/30">
                Izin Bank Aktif
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] tabular-nums text-[#8793A8]">
            {profile
              ? `${profile.owner_name} | ${profile.sector} | Kec. ${profile.district} | Target KUR ${formatIdr(profile.target_plafon)} (${profile.target_tenor} bln)`
              : 'Pilih profil usaha atau tambahkan usaha baru.'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:shrink-0">
          {profiles.length > 1 && (
            <div className="min-w-0">
              <label htmlFor="umkm-profile-select" className="sr-only">
                Pilih Profil UMKM
              </label>
              <select
                id="umkm-profile-select"
                value={String(activeUmkmId)}
                onChange={(e) => handleSelectProfile(Number(e.target.value))}
                className="h-11 w-full min-w-0 rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[14px] font-medium text-[#EEF1F6] hover:border-[#8FB4E3]/55 focus:border-2 focus:border-[#8FB4E3] sm:w-auto sm:min-w-[240px]"
              >
                {profiles.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.business_name}
                    {!user && SEED_BUSINESS_NAMES.has(item.business_name) ? ' (Contoh)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            ref={newProfileBtnRef}
            type="button"
            onClick={() => {
              setFormError('');
              setNewBusinessName('');
              setNewOwnerName(user?.full_name || '');
              setNewSector('');
              setNewDistrict('Coblong');
              setNewTargetPlafon('20000000');
              setNewTargetTenor('24');
              setCreateOpen(true);
            }}
            className="clearday-ease inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-[10px] border border-[#27406B] bg-[#0C1B33] px-5 text-[14px] font-semibold text-[#EEF1F6] transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1F3963] hover:text-[#8FB4E3] sm:w-auto"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            <span>Profil Usaha Baru</span>
          </button>
        </div>
      </section>
      </ScrollFadeUp>

      {/* 4 SQL KPI Cards */}
      <dl className="no-print mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {metrics.map((item, idx) => (
          <ScrollFadeUp key={item.label} delay={idx * 0.05} className="h-full">
            <InteractiveTiltCard
              maxTilt={4}
              className="siaga-glossy-card h-full min-w-0 rounded-[20px] p-5 sm:p-6"
            >
              <dt className="text-[13px] font-medium text-[#8793A8]">{item.label}</dt>
              <dd className="mt-2">
                {evaluation ? (
                  <CleardayFigure value={item.value} toneClass={item.toneClass} />
                ) : (
                  <span className="text-[24px] font-semibold text-[#8793A8]">-</span>
                )}
              </dd>
              <dd className="mt-2 text-[12px] leading-snug tabular-nums text-[#8793A8]">{item.note}</dd>
            </InteractiveTiltCard>
          </ScrollFadeUp>
        ))}
      </dl>

      {/* Sub-Portal Clean Text Tabs */}
      <nav
        aria-label="Sub-menu workspace UMKM"
        className="no-print mt-8 flex flex-nowrap gap-6 overflow-x-auto border-b border-[#27406B] sm:flex-wrap sm:overflow-visible"
      >
        {[
          { to: '/workspace', id: 'WORKSPACE', label: 'Pembukuan, Verifikasi & Simulasi KUR' },
          { to: '/workspace/laporan', id: 'LAPORAN', label: 'Laporan Laba Rugi & Estimasi Pajak' },
          { to: '/workspace/profil', id: 'PROFIL', label: 'Profil Usaha, Legalitas & Izin Bank' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <AppLink
              key={tab.id}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`siaga-nav-link-clean -mb-px shrink-0 whitespace-nowrap border-b-2 pb-3 pt-1 text-[14px] ${
                active
                  ? 'border-[#8FB4E3] font-semibold text-[#8FB4E3]'
                  : 'border-transparent font-medium text-[#8793A8] hover:text-[#EEF1F6]'
              }`}
            >
              {tab.label}
            </AppLink>
          );
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#FCA5A5]/30 bg-[#3D1522] px-4 py-3 text-[14px] font-medium text-[#FCA5A5]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadWorkspace(activeUmkmId, simPlafon, simTenor)}
            className="inline-flex min-h-[42px] items-center rounded-[10px] bg-[#FCA5A5] px-4 text-[13px] font-bold text-[#0C1B33]"
          >
            Muat Ulang Data
          </button>
        </div>
      )}

      {loading && !summary ? (
        <div className="mt-6">
          <WorkspaceSkeleton />
        </div>
      ) : !summary ? (
        <div className="mt-6 rounded-[20px] border border-[#27406B] bg-[#16294A] p-10 text-center">
          <p className="text-[16px] font-semibold text-[#EEF1F6]">Data UMKM belum tersedia</p>
          <p className="mt-1.5 text-[14px] text-[#8793A8]">
            Pastikan server backend berjalan dan skema database sudah terpasang
          </p>
        </div>
      ) : activeTab === 'WORKSPACE' ? (
        <div className="mt-6 space-y-6 print:mt-0 print:space-y-0">
          {/* Priority Action Recommendations & Monthly Cashflow Trend */}
          <ScrollFadeUp className="no-print">
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="siaga-section-h2">
                  Langkah Prioritas Peningkatan Skor KUR
                </h2>
                <span className="inline-flex h-6 items-center rounded-full border border-[#27406B] bg-[#0C1B33] px-2.5 text-[12px] font-medium tabular-nums text-[#8FB4E3]">
                  Skor Saat Ini: {evaluation.readiness_score}/100
                </span>
              </div>
              <p className="mt-1.5 max-w-[65ch] text-[13px] leading-relaxed text-[#8793A8]">
                Rekomendasi langkah paling berdampak berdasarkan catatan kas usaha Anda
              </p>

              {summary.action_items && summary.action_items.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {summary.action_items.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-col justify-between rounded-[14px] bg-[#0C1B33] p-4 ring-1 ring-[#27406B]"
                    >
                      <div>
                        <span className="inline-flex h-6 items-center rounded-full border border-[#8FB4E3]/30 bg-[#1F3963] px-2.5 text-[12px] font-semibold text-[#8FB4E3]">
                          {act.impact}
                        </span>
                        <h3 className="mt-2.5 text-[15px] font-bold leading-snug text-[#EEF1F6]">
                          {act.title}
                        </h3>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-[#8793A8]">
                          {act.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleActionClick(act)}
                        className="mt-4 inline-flex min-h-[40px] w-fit items-center rounded-[10px] bg-[#8FB4E3] px-4 text-[12px] font-bold text-[#0C1B33] transition-colors hover:bg-[#A8C6ED]"
                      >
                        {act.cta_label}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-[14px] border border-[#34D399]/30 bg-[#0D3B2E] p-4 text-[13px] font-medium leading-relaxed text-[#6EE7B7]">
                  Seluruh indikator pembukuan, persetujuan pemilik, legalitas, dan izin bank sudah lengkap.
                </div>
              )}
            </div>

            {/* Monthly Cashflow Question-Driven Chart */}
            <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8 lg:col-span-5">
              <h2 className="siaga-section-h2">
                Bagaimana Perbandingan Omzet &amp; Beban per Bulan?
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-[12px] font-medium text-[#8793A8]">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#8FB4E3]" />
                  <span>Omzet Usaha</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#526583]" />
                  <span>Beban Operasional</span>
                </span>
              </div>

              {monthlyTrends.length === 0 ? (
                <p className="mt-6 rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-4 text-[13px] leading-relaxed text-[#8793A8]">
                  Belum ada riwayat transaksi bulanan. Catat transaksi pertama di panel Pembukuan Cepat.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {monthlyTrends.map((m) => {
                    const incPct = Math.max(4, Math.round((Number(m.income) / maxTrendIncome) * 100));
                    const expPct = Math.max(4, Math.round((Number(m.expense) / maxTrendIncome) * 100));
                    return (
                      <div key={m.month_key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="font-semibold text-[#EEF1F6]">{m.month_label}</span>
                          <span className="font-semibold tabular-nums text-[#6EE7B7]">
                            Laba: {formatIdr(m.net_profit)}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2.5">
                            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#0C1B33]">
                              <div
                                className="h-full rounded-full bg-[#8FB4E3]"
                                style={{ width: `${incPct}%` }}
                              />
                            </div>
                            <span className="w-28 shrink-0 text-right text-[12px] font-medium tabular-nums text-[#EEF1F6]">
                              {formatIdr(m.income)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0C1B33]">
                              <div
                                className="h-full rounded-full bg-[#526583]"
                                style={{ width: `${expPct}%` }}
                              />
                            </div>
                            <span className="w-28 shrink-0 text-right text-[12px] tabular-nums text-[#8793A8]">
                              {formatIdr(m.expense)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          </ScrollFadeUp>

          {/* Main 2-Column Workspace */}
          <div
            ref={workspaceGridRef}
            className="print-dossier-grid grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
          >
            <div className="no-print min-w-0 space-y-6 lg:col-span-7">
              <div data-gsap-above>
                <QuickBookkeepingPanel
                  key={activeUmkmId}
                  umkmId={activeUmkmId}
                  businessSector={summary?.profile?.sector || ''}
                  transactions={transactions}
                  onTransactionCreated={handleTransactionCreated}
                  onJumpToReview={() => {
                    const target = document.getElementById('panel-hitl');
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />
              </div>

              <ScrollFadeUp delay={0.06}>
                <AgentHitlPanel
                  flaggedTransactions={summary.flagged_transactions}
                  latestProposal={summary.latest_proposal}
                  auditLogs={summary.audit_logs}
                  simPlafon={simPlafon}
                  simTenor={simTenor}
                  auditing={auditing}
                  approving={approving}
                  onRunAudit={handleRunAudit}
                  onReclassifyTransaction={handleReclassifyTransaction}
                  onApproveProposal={handleApproveProposal}
                />
              </ScrollFadeUp>
            </div>

            <div className="print-dossier-col grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 lg:sticky lg:top-24 lg:col-span-5 lg:grid-cols-1">
              <div data-gsap-above className="no-print">
                <KurSimulationPanel
                  evaluation={summary.evaluation}
                  simPlafon={simPlafon}
                  simTenor={simTenor}
                  simulating={simulating}
                  onChangeSimulation={handleSimulationChange}
                />
              </div>

              <ScrollFadeUp delay={0.08} className="print-dossier-wrap">
                <BankDossierCard
                  dossier={summary.dossier}
                  latestProposal={summary.latest_proposal}
                  profile={summary.profile}
                  evaluation={summary.evaluation}
                  transactions={transactions}
                />
              </ScrollFadeUp>
            </div>
          </div>
        </div>
      ) : activeTab === 'LAPORAN' ? (
        /* TAB 2: LAPORAN LABA RUGI & ESTIMASI PPH FINAL UMKM */
        <ScrollFadeUp className="mt-6 space-y-6 print:mt-0">
          <section className="space-y-6">
          <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8 print:border-0 print:bg-[#FFFFFF] print:p-0">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#27406B] pb-6 print:border-[#DCE4F0]">
              <div>
                <h2 className="text-[22px] font-bold leading-[1.2] tracking-[0.01em] text-[#EEF1F6] print:text-[#0F172A]">
                  Laporan Laba Rugi &amp; Estimasi Pajak UMKM
                </h2>
                <p className="mt-1.5 text-[14px] leading-relaxed tabular-nums text-[#8793A8] print:text-[#475569]">
                  {profile.business_name} | Pemilik: {profile.owner_name} | Periode tercatat:{' '}
                  {evaluation.months_recorded} bulan ({evaluation.total_transactions} transaksi)
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print clearday-btn-primary inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-[10px] px-5 text-[14px] font-bold"
              >
                Cetak / Simpan PDF Laporan
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <h3 className="text-[16px] font-bold text-[#EEF1F6] print:text-[#0F172A]">
                  Ringkasan Laba Rugi Operasional
                </h3>
                <dl className="print-avoid-break divide-y divide-[#27406B] rounded-[16px] bg-[#0C1B33] p-4 ring-1 ring-[#27406B] print:divide-[#DCE4F0] print:bg-[#F4F7FC] print:ring-[#DCE4F0]">
                  <div className="flex items-center justify-between py-2.5 text-[14px]">
                    <dt className="text-[#8793A8] print:text-[#475569]">Total Pendapatan / Omzet Usaha</dt>
                    <dd className="font-semibold tabular-nums text-[#EEF1F6] print:text-[#0F172A]">
                      {formatIdr(evaluation.total_income)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5 text-[14px]">
                    <dt className="text-[#8793A8] print:text-[#475569]">Total Beban Operasional Usaha</dt>
                    <dd className="font-semibold tabular-nums text-[#EEF1F6] print:text-[#0F172A]">
                      ({formatIdr(evaluation.total_expense)})
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3 text-[15px]">
                    <dt className="font-semibold text-[#EEF1F6] print:text-[#0F172A]">Laba Bersih Operasional</dt>
                    <dd className="font-semibold tabular-nums text-[#6EE7B7] print:text-[#176B39]">
                      {formatIdr(evaluation.net_profit)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5 text-[14px]">
                    <dt className="text-[#8793A8] print:text-[#475569]">Margin Laba Bersih Usaha</dt>
                    <dd className="font-semibold tabular-nums text-[#8FB4E3] print:text-[#1249B8]">
                      {formatPercent(evaluation.profit_margin_percent)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5 text-[14px]">
                    <dt className="text-[#8793A8] print:text-[#475569]">
                      Pengeluaran Pribadi / Prive (Dipisahkan dari Beban Usaha)
                    </dt>
                    <dd className="font-semibold tabular-nums text-[#FCA5A5] print:text-[#C5221F]">
                      {formatIdr(evaluation.total_prive)}
                    </dd>
                  </div>
                </dl>

                {/* Top Categories */}
                <h3 className="pt-3 text-[16px] font-bold text-[#EEF1F6] print:text-[#0F172A]">
                  Komposisi Kategori Kas Terbesar
                </h3>
                {summary.top_categories && summary.top_categories.length > 0 ? (
                  <div className="divide-y divide-[#27406B] rounded-[16px] border border-[#27406B] bg-[#0C1B33] print:divide-[#DCE4F0] print:border-[#DCE4F0] print:bg-[#FFFFFF]">
                    {summary.top_categories.map((cat) => {
                      const meta = TX_TYPE_META[cat.tx_type] || TX_TYPE_META.EXPENSE;
                      return (
                        <div
                          key={`${cat.tx_type}-${cat.category}`}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13px]"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                            <span className="font-medium text-[#EEF1F6] print:text-[#0F172A]">{cat.category}</span>
                            <span className="tabular-nums text-[#8793A8] print:text-[#475569]">({cat.tx_count}x)</span>
                          </div>
                          <span className="font-semibold tabular-nums text-[#EEF1F6] print:text-[#0F172A]">
                            {formatIdr(cat.total_amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[13px] text-[#8793A8]">Belum ada rincian kategori transaksi.</p>
                )}
              </div>

              {/* PPh Final UMKM 0.5% Card */}
              <div className="lg:col-span-5">
                <div className="print-avoid-break rounded-[20px] border border-[#27406B] bg-[#0C1B33] p-6 print:border-[#DCE4F0] print:bg-[#F4F7FC]">
                  <span
                    className={`inline-flex h-6 items-center rounded-full px-3 text-[12px] font-semibold ${
                      Number(evaluation.estimated_pph_final) > 0
                        ? 'bg-[#1F3963] text-[#8FB4E3] ring-1 ring-[#8FB4E3]/30'
                        : 'bg-[#0D3B2E] text-[#6EE7B7] ring-1 ring-[#34D399]/30'
                    }`}
                  >
                    {Number(evaluation.estimated_pph_final) > 0
                      ? 'Melewati Ambang Bebas Pajak'
                      : 'Bebas PPh Final (Di Bawah Ambang)'}
                  </span>

                  <h3 className="mt-3 text-[18px] font-bold leading-[1.2] tracking-[0.01em] text-[#EEF1F6] print:text-[#0F172A]">
                    Estimasi PPh Final UMKM 0,5% (PP 55/2022)
                  </h3>
                  <p className="mt-1.5 max-w-[65ch] text-[13px] leading-relaxed text-[#8793A8] print:text-[#475569]">
                    Wajib Pajak Orang Pribadi UMKM mendapat fasilitas bebas PPh Final untuk peredaran
                    bruto (omzet) sampai Rp 500.000.000 per tahun. Pajak 0,5% hanya dihitung atas
                    selisih di atas ambang tersebut.
                  </p>

                  <dl className="mt-4 space-y-2.5 rounded-[14px] border border-[#27406B] bg-[#16294A] p-4 text-[13px] print:border-[#DCE4F0] print:bg-[#FFFFFF]">
                    <div className="flex items-center justify-between">
                      <dt className="text-[#8793A8] print:text-[#475569]">Kategori Wajib Pajak</dt>
                      <dd className="font-semibold text-[#EEF1F6] print:text-[#0F172A]">
                        {profile.taxpayer_type === 'BADAN_USAHA' ? 'Badan Usaha' : 'Orang Pribadi'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#8793A8] print:text-[#475569]">Omzet Tahun Berjalan</dt>
                      <dd className="font-semibold tabular-nums text-[#EEF1F6] print:text-[#0F172A]">
                        {formatIdr(evaluation.current_year_income)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#8793A8] print:text-[#475569]">Ambang Bebas Pajak</dt>
                      <dd className="font-semibold tabular-nums text-[#EEF1F6] print:text-[#0F172A]">
                        {formatIdr(evaluation.tax_exempt_threshold)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#8793A8] print:text-[#475569]">Dasar Omzet Kena Pajak</dt>
                      <dd className="font-semibold tabular-nums text-[#EEF1F6] print:text-[#0F172A]">
                        {formatIdr(evaluation.taxable_income)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#27406B] pt-2.5 text-[15px] print:border-[#DCE4F0]">
                      <dt className="font-semibold text-[#EEF1F6] print:text-[#0F172A]">Estimasi PPh Final (0,5%)</dt>
                      <dd className="font-semibold tabular-nums text-[#8FB4E3] print:text-[#1249B8]">
                        {formatIdr(evaluation.estimated_pph_final)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
          </section>
        </ScrollFadeUp>
      ) : (
        /* TAB 3: PROFIL USAHA, LEGALITAS & BANK CONSENT */
        <ScrollFadeUp className="mt-6">
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <form
            onSubmit={handleSaveSettings}
            className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8 lg:col-span-7"
          >
            <h2 className="siaga-section-h2">
              Identitas Usaha, Pajak &amp; Izin Berbagi ke Bank
            </h2>
            <p className="mt-1.5 max-w-[65ch] text-[13px] leading-relaxed text-[#8793A8]">
              Informasi ini digunakan pada Dossier KUR Siap-Bank, pemetaan kecamatan Pembina UMKM, dan pengaturan akses mitra bank.
            </p>

            {settingsDraft && (
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-business" className="text-[13px] font-medium text-[#EEF1F6]">
                      Nama Usaha
                    </label>
                    <input
                      id="set-business"
                      type="text"
                      required
                      value={settingsDraft.business_name}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, business_name: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-owner" className="text-[13px] font-medium text-[#EEF1F6]">
                      Nama Pemilik
                    </label>
                    <input
                      id="set-owner"
                      type="text"
                      required
                      value={settingsDraft.owner_name}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, owner_name: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-sector" className="text-[13px] font-medium text-[#EEF1F6]">
                      Kategori / Sektor Usaha
                    </label>
                    <input
                      id="set-sector"
                      type="text"
                      required
                      value={settingsDraft.sector}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, sector: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-district" className="text-[13px] font-medium text-[#EEF1F6]">
                      Kecamatan Wilayah Usaha
                    </label>
                    <select
                      id="set-district"
                      value={settingsDraft.district}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, district: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-address" className="text-[13px] font-medium text-[#EEF1F6]">
                      Alamat Tempat Usaha
                    </label>
                    <input
                      id="set-address"
                      type="text"
                      value={settingsDraft.address}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, address: e.target.value }))
                      }
                      placeholder="Contoh: Jl. Tubagus Ismail No. 24"
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-phone" className="text-[13px] font-medium text-[#EEF1F6]">
                      Nomor Telepon / WhatsApp Usaha
                    </label>
                    <input
                      id="set-phone"
                      type="text"
                      value={settingsDraft.phone}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="0812xxxxxxxx"
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="set-taxpayer" className="text-[13px] font-medium text-[#EEF1F6]">
                      Kategori Wajib Pajak
                    </label>
                    <select
                      id="set-taxpayer"
                      value={settingsDraft.taxpayer_type}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, taxpayer_type: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    >
                      <option value="ORANG_PRIBADI">Orang Pribadi</option>
                      <option value="BADAN_USAHA">Badan Usaha (CV/PT)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="set-plafon" className="text-[13px] font-medium text-[#EEF1F6]">
                      Target Plafon KUR (Rp)
                    </label>
                    <input
                      id="set-plafon"
                      type="number"
                      min="1000000"
                      max="500000000"
                      step="1"
                      required
                      value={settingsDraft.target_plafon}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, target_plafon: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] tabular-nums text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-tenor" className="text-[13px] font-medium text-[#EEF1F6]">
                      Tenor Rencana
                    </label>
                    <select
                      id="set-tenor"
                      value={settingsDraft.target_tenor}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, target_tenor: e.target.value }))
                      }
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    >
                      {TENOR_OPTIONS.map((m) => (
                        <option key={m} value={String(m)}>
                          {m} Bulan
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Legalitas Checklist */}
                <fieldset className="rounded-[16px] bg-[#0C1B33] p-4 ring-1 ring-[#27406B]">
                  <legend className="px-1 text-[13px] font-semibold text-[#EEF1F6]">
                    Kelengkapan Legalitas Usaha
                  </legend>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {[
                      { key: 'has_nib', label: 'Nomor Induk Berusaha (NIB)' },
                      { key: 'has_pirt', label: 'Sertifikat P-IRT / Merek' },
                      { key: 'has_halal', label: 'Sertifikasi Halal' },
                    ].map((doc) => (
                      <label
                        key={doc.key}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-[12px] bg-[#16294A] px-3 py-2 text-[13px] font-medium text-[#EEF1F6] ring-1 ring-[#27406B]"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(settingsDraft[doc.key])}
                          onChange={(e) =>
                            setSettingsDraft((prev) => ({
                              ...prev,
                              [doc.key]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[#8FB4E3]"
                        />
                        <span>{doc.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* Bank Consent Toggle */}
                <div className="rounded-[18px] border border-[#8FB4E3]/35 bg-[#1F3963]/85 p-4">
                  <label className="flex min-h-[44px] items-start gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(settingsDraft.bank_consent)}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, bank_consent: e.target.checked }))
                      }
                      className="mt-1 h-5 w-5 shrink-0 accent-[#8FB4E3]"
                    />
                    <span>
                      <span className="block text-[14px] font-semibold text-[#EEF1F6]">
                        Izinkan Mitra Bank Penyalur KUR meninjau profil kelayakan &amp; Dossier KUR usaha saya
                      </span>
                      <span className="mt-1 block text-[12px] leading-relaxed text-[#8793A8]">
                        Analis bank hanya melihat identitas usaha, skor kelayakan, dan ringkasan
                        Dossier KUR Anda. Catatan transaksi harian mentah tidak pernah dibagikan.
                      </span>
                    </span>
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="clearday-btn-primary inline-flex h-12 items-center justify-center rounded-[10px] px-6 text-[15px] font-bold"
                  >
                    {savingSettings ? 'Menyimpan Perubahan' : 'Simpan Profil & Pengaturan Izin'}
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Bank Review Status Side Card */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-[20px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8">
              <h3 className="siaga-section-h2">
                Status Peninjauan Mitra Bank
              </h3>
              <p className="mt-1.5 max-w-[60ch] text-[13px] leading-relaxed text-[#8793A8]">
                Pembaruan langsung dari meja analis KUR perbankan atas berkas yang Anda izinkan.
              </p>

              {!profile.bank_consent ? (
                <div className="mt-4 rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-4 text-[13px] leading-relaxed text-[#8793A8]">
                  Izin berbagi berkas ke mitra bank saat ini <strong className="text-[#EEF1F6]">Nonaktif</strong>. Usaha Anda
                  tidak ditampilkan di daftar pengajuan Portal Mitra Bank.
                </div>
              ) : summary.bank_review ? (
                <div className="mt-4 space-y-3 rounded-[14px] bg-[#0C1B33] p-4 ring-1 ring-[#27406B]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {bankReviewMeta && (
                      <span className={`inline-flex h-6 items-center rounded-full px-3 text-[12px] font-semibold ${bankReviewMeta.badgeClass}`}>
                        {bankReviewMeta.label}
                      </span>
                    )}
                    {summary.bank_review.reviewed_at && (
                      <span className="text-[12px] text-[#8793A8]">
                        {formatDateTimeId(summary.bank_review.reviewed_at)}
                      </span>
                    )}
                  </div>
                  {summary.bank_review.reviewed_plafon && (
                    <p className="text-[14px] font-semibold tabular-nums text-[#EEF1F6]">
                      Plafon Ditinjau: {formatIdr(summary.bank_review.reviewed_plafon)} (
                      {summary.bank_review.reviewed_tenor} bulan)
                    </p>
                  )}
                  <p className="text-[13px] text-[#8793A8]">
                    {summary.bank_review.reviewer_note ||
                      'Berkas Anda sudah masuk antrean peninjauan analis KUR mitra bank.'}
                  </p>
                  {summary.bank_review.reviewer_name && (
                    <p className="text-[12px] font-medium text-[#EEF1F6]">
                      Analis: {summary.bank_review.reviewer_name}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-4 rounded-[14px] border border-[#8FB4E3]/30 bg-[#1F3963] p-4 text-[13px] text-[#8FB4E3]">
                  Izin akses mitra bank aktif. Menunggu peninjauan dari analis KUR mitra perbankan.
                </div>
              )}
            </div>
          </div>
        </section>
        </ScrollFadeUp>
      )}

      {/* Modal Buat Profil Usaha Baru */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            key="new-profile-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-profile-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setCreateOpen(false);
                newProfileBtnRef.current?.focus();
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E1C]/75 px-4 py-6 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              transition={{ duration: 0.22 }}
              className="clearday-float-shadow w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#27406B] bg-[#16294A] p-6 sm:p-8"
              style={{ maxHeight: 'calc(100vh - 2rem)' }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="new-profile-modal-title"
                    className="text-[22px] font-bold leading-[1.2] tracking-[0.01em] text-[#EEF1F6]"
                  >
                    Buat Profil Usaha Baru
                  </h2>
                  <p className="mt-1.5 max-w-[55ch] text-[14px] leading-relaxed text-[#8793A8]">
                    Tambahkan unit usaha baru untuk pembukuan terpisah dan simulasi KUR.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    newProfileBtnRef.current?.focus();
                  }}
                  aria-label="Tutup form profil baru"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[#27406B] bg-[#0C1B33] text-[#EEF1F6] hover:bg-[#1F3963]"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmitNewProfile} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="new-business-name" className="text-[13px] font-medium text-[#EEF1F6]">
                    Nama Usaha
                  </label>
                  <input
                    ref={businessNameInputRef}
                    id="new-business-name"
                    type="text"
                    required
                    maxLength={150}
                    value={newBusinessName}
                    onChange={(e) => setNewBusinessName(e.target.value)}
                    placeholder="Contoh: Warung Kopi Nusantara"
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="new-owner-name" className="text-[13px] font-medium text-[#EEF1F6]">
                      Nama Pemilik
                    </label>
                    <input
                      id="new-owner-name"
                      type="text"
                      required
                      maxLength={120}
                      value={newOwnerName}
                      onChange={(e) => setNewOwnerName(e.target.value)}
                      placeholder="Contoh: Bapak Andi Pratama"
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-district" className="text-[13px] font-medium text-[#EEF1F6]">
                      Kecamatan
                    </label>
                    <select
                      id="new-district"
                      value={newDistrict}
                      onChange={(e) => setNewDistrict(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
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
                  <label htmlFor="new-business-sector" className="text-[13px] font-medium text-[#EEF1F6]">
                    Sektor Usaha
                  </label>
                  <input
                    id="new-business-sector"
                    type="text"
                    required
                    maxLength={100}
                    value={newSector}
                    onChange={(e) => setNewSector(e.target.value)}
                    placeholder="Contoh: Kuliner & Minuman"
                    className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="new-target-plafon" className="text-[13px] font-medium text-[#EEF1F6]">
                      Target Plafon KUR (Rp)
                    </label>
                    <input
                      id="new-target-plafon"
                      type="number"
                      min="1000000"
                      max="500000000"
                      step="1"
                      required
                      value={newTargetPlafon}
                      onChange={(e) => setNewTargetPlafon(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] tabular-nums text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-target-tenor" className="text-[13px] font-medium text-[#EEF1F6]">
                      Tenor Rencana
                    </label>
                    <select
                      id="new-target-tenor"
                      value={newTargetTenor}
                      onChange={(e) => setNewTargetTenor(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#0C1B33] px-4 text-[16px] text-[#EEF1F6] focus:border-2 focus:border-[#8FB4E3]"
                    >
                      {TENOR_OPTIONS.map((months) => (
                        <option key={months} value={String(months)}>
                          {months} Bulan
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {formError && (
                  <div role="alert" className="rounded-[14px] border border-[#FCA5A5]/30 bg-[#3D1522] px-4 py-3 text-[13px] font-medium text-[#FCA5A5]">
                    {formError}
                  </div>
                )}

                <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateOpen(false);
                      newProfileBtnRef.current?.focus();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#27406B] bg-[#0C1B33] px-5 text-[14px] font-medium text-[#EEF1F6] hover:bg-[#1F3963]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={creatingProfile}
                    className="clearday-btn-primary inline-flex h-12 items-center justify-center rounded-[10px] px-6 text-[14px] font-bold"
                  >
                    {creatingProfile ? 'Menyimpan' : 'Simpan & Aktifkan Profil'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {activeUmkmId && (
        <SiagaAssistantWidget
          umkmId={activeUmkmId}
          businessName={profile?.business_name || ''}
          simPlafon={simPlafon}
          simTenor={simTenor}
        />
      )}
    </main>
    </div>
  );
}
