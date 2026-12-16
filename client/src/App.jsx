import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);
import {
  approveProposal,
  createUmkmProfile,
  getHealth,
  getTransactions,
  getUmkmProfiles,
  getUmkmSummary,
  runAgentAudit,
  updateTransaction,
} from './api/client.js';
import AgentHitlPanel from './components/AgentHitlPanel.jsx';
import BankDossierCard from './components/BankDossierCard.jsx';
import KurSimulationPanel from './components/KurSimulationPanel.jsx';
import QuickBookkeepingPanel from './components/QuickBookkeepingPanel.jsx';
import WorkspaceHeader from './components/WorkspaceHeader.jsx';
import WorkspaceSkeleton from './components/WorkspaceSkeleton.jsx';

const DEFAULT_UMKM_ID = 1;

export default function App() {
  const [profiles, setProfiles] = useState([]);
  const [activeUmkmId, setActiveUmkmId] = useState(DEFAULT_UMKM_ID);
  const [health, setHealth] = useState({ status: 'checking', db: 'unknown', groq_configured: false });
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [simPlafon, setSimPlafon] = useState(25000000);
  const [simTenor, setSimTenor] = useState(24);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [error, setError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  const simRequestIdRef = useRef(0);
  const workspaceGridRef = useRef(null);
  const hasAnimatedGridRef = useRef(false);

  const loadWorkspace = useCallback(
    async (targetUmkmId, plafonOverride = null, tenorOverride = null) => {
      const [healthData, profilesData, summaryData, txData] = await Promise.all([
        getHealth(),
        getUmkmProfiles(),
        getUmkmSummary(targetUmkmId, {
          plafon: plafonOverride ?? undefined,
          tenor: tenorOverride ?? undefined,
        }),
        getTransactions({ umkmId: targetUmkmId }),
      ]);

      setHealth(healthData);
      setProfiles(profilesData.profiles || []);
      setSummary(summaryData);
      setTransactions(txData.transactions || []);

      if (plafonOverride === null && summaryData?.profile?.target_plafon) {
        setSimPlafon(Number(summaryData.profile.target_plafon));
      }
      if (tenorOverride === null && summaryData?.profile?.target_tenor) {
        setSimTenor(Number(summaryData.profile.target_tenor));
      }

      return summaryData;
    },
    []
  );

  const reloadAll = useCallback(
    async (plafonOverride = simPlafon, tenorOverride = simTenor) => {
      setLoading(true);
      setError('');
      try {
        await loadWorkspace(activeUmkmId, plafonOverride, tenorOverride);
      } catch (err) {
        setError(err.message || 'Gagal memuat data SiagaKur dari server.');
      } finally {
        setLoading(false);
      }
    },
    [activeUmkmId, loadWorkspace, simPlafon, simTenor]
  );

  useEffect(() => {
    if (!statusNotice) return undefined;
    const timer = setTimeout(() => setStatusNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  useEffect(() => {
    if (!summary || hasAnimatedGridRef.current || !workspaceGridRef.current) return undefined;
    hasAnimatedGridRef.current = true;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap-above]', {
          y: 20,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.utils.toArray('[data-gsap-scroll]').forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          });
        });
      }, workspaceGridRef);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [summary]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        await loadWorkspace(activeUmkmId, null, null);
      } catch (err) {
        if (active) {
          setError(err.message || 'Gagal memuat workspace SiagaKur.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [activeUmkmId, loadWorkspace]);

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
      setStatusNotice(`Menampilkan workspace pembukuan ${chosen.business_name}.`);
    }
    setActiveUmkmId(parsedId);
  }

  async function handleCreateProfile(payload) {
    setCreatingProfile(true);
    setError('');
    try {
      const result = await createUmkmProfile(payload);
      const created = result.profile;
      simRequestIdRef.current += 1;
      setSimulating(false);
      setSimPlafon(Number(created.target_plafon));
      setSimTenor(Number(created.target_tenor));
      setProfiles((prev) => [...prev, created]);
      setActiveUmkmId(Number(created.id));
      setStatusNotice(
        `Profil usaha "${created.business_name}" berhasil ditambahkan dan diaktifkan.`
      );
      return created;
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
    setStatusNotice(`Transaksi "${rawText}" berhasil disimpan ke pembukuan.`);
  }

  async function handleReclassifyTransaction(txId, payload) {
    await updateTransaction(txId, payload);
    await loadWorkspace(activeUmkmId, simPlafon, simTenor);
    setStatusNotice(`Transaksi #${txId} selesai diverifikasi dan skor KUR diperbarui oleh SQL.`);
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
      setStatusNotice(
        `Proposal audit #${auditResult.proposal.id} dibuat pada status PENDING_HUMAN. Menunggu persetujuan pemilik usaha.`
      );
    } catch (err) {
      setError(err.message || 'Gagal menjalankan audit agen KUR.');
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
      setStatusNotice(
        `Proposal #${proposalId} disetujui (APPROVED). Dossier KUR Siap-Bank kini terbuka.`
      );
    } catch (err) {
      setError(err.message || 'Gagal menyetujui proposal KUR.');
    } finally {
      setApproving(false);
    }
  }

  function handleJumpToReview() {
    const target = document.getElementById('panel-hitl');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="min-h-screen bg-[#FCFCFE] text-[#0B1220]">
      <WorkspaceHeader
        health={health}
        profile={summary?.profile}
        evaluation={summary?.evaluation}
        profiles={profiles}
        activeUmkmId={activeUmkmId}
        creatingProfile={creatingProfile}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
      />

      <main id="main-workspace" className="mx-auto max-w-[1200px] px-5 py-8 md:px-8">
        {error && (
          <div
            role="alert"
            className="clearday-fade-in no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#FDE7E5] px-4 py-3 text-[14px] font-medium text-[#C5221F]"
          >
            <div className="flex items-center gap-2">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="h-4 w-4 shrink-0"
              >
                <circle cx="10" cy="10" r="8" />
                <path d="M10 6v4.5M10 13.5h.01" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => reloadAll(simPlafon, simTenor)}
              className="inline-flex min-h-[44px] items-center rounded-full bg-[#C5221F] px-4 text-[13px] font-medium text-[#FFFFFF] transition-transform duration-150 hover:bg-[#A31B18] active:scale-[0.985]"
            >
              Muat Ulang Data
            </button>
          </div>
        )}

        {loading && !summary ? (
          <WorkspaceSkeleton />
        ) : !summary ? (
          <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-10 text-center">
            <p className="text-[16px] font-semibold text-[#0B1220]">
              Data UMKM belum tersedia.
            </p>
            <p className="mt-1.5 text-[14px] text-[#5A6475]">
              Pastikan server backend berjalan dan skema database sudah terpasang.
            </p>
            <button
              type="button"
              onClick={() => reloadAll(null, null)}
              className="clearday-btn-primary mt-5 inline-flex h-12 items-center rounded-full px-6 text-[15px] font-medium"
            >
              Coba Muat Ulang
            </button>
          </div>
        ) : (
          <div
            ref={workspaceGridRef}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
          >
            <div className="min-w-0 space-y-6 lg:col-span-7">
              <div data-gsap-above>
                <QuickBookkeepingPanel
                  key={activeUmkmId}
                  umkmId={activeUmkmId}
                  businessSector={summary?.profile?.sector || ''}
                  transactions={transactions}
                  onTransactionCreated={handleTransactionCreated}
                  onJumpToReview={handleJumpToReview}
                />
              </div>

              <div data-gsap-scroll>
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
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 lg:sticky lg:top-24 lg:col-span-5 lg:grid-cols-1">
              <div data-gsap-above>
                <KurSimulationPanel
                  evaluation={summary.evaluation}
                  simPlafon={simPlafon}
                  simTenor={simTenor}
                  simulating={simulating}
                  onChangeSimulation={handleSimulationChange}
                />
              </div>

              <div data-gsap-scroll>
                <BankDossierCard
                  dossier={summary.dossier}
                  latestProposal={summary.latest_proposal}
                />
              </div>
            </div>
          </div>
        )}
      </main>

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
            className="clearday-float-shadow no-print fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-3 rounded-[20px] border border-[#176B39]/20 bg-[#FFFFFF] p-3.5 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-md"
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
              <p className="text-[13px] font-medium leading-snug text-[#0B1220]">
                {statusNotice}
              </p>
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
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center md:px-8">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="clearday-ring-mark inline-block h-6 w-6 shrink-0 rounded-full" />
            <p className="text-[13px] text-[#5A6475]">
              SiagaKur: Pembukuan dan Audit Kesiapan KUR UMKM. Kalkulasi finansial dieksekusi oleh PostgreSQL Stored Functions.
            </p>
          </div>

          <a
            href="#top-dashboard"
            className="wayfarer-arrow-link inline-flex min-h-[44px] shrink-0 items-center text-[14px] font-medium text-[#5A6475] underline-offset-4 hover:text-[#0B1220] hover:underline"
          >
            <span>Kembali ke Atas</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M8 13V3M4 7l4-4 4 4" />
            </svg>
          </a>
        </div>
      </footer>
      </div>
    </MotionConfig>
  );
}
