import { useCallback, useEffect, useRef, useState } from 'react';
import {
  approveProposal,
  getHealth,
  getTransactions,
  getUmkmSummary,
  runAgentAudit,
  updateTransaction,
} from './api/client.js';
import AgentHitlPanel from './components/AgentHitlPanel.jsx';
import BankDossierCard from './components/BankDossierCard.jsx';
import KurSimulationPanel from './components/KurSimulationPanel.jsx';
import QuickBookkeepingPanel from './components/QuickBookkeepingPanel.jsx';
import WorkspaceHeader from './components/WorkspaceHeader.jsx';

const UMKM_ID = 1;

export default function App() {
  const [health, setHealth] = useState({ status: 'checking', db: 'unknown', groq_configured: false });
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [simPlafon, setSimPlafon] = useState(25000000);
  const [simTenor, setSimTenor] = useState(24);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  const simRequestIdRef = useRef(0);

  const loadWorkspace = useCallback(async (plafonOverride = null, tenorOverride = null) => {
    const [healthData, summaryData, txData] = await Promise.all([
      getHealth(),
      getUmkmSummary(UMKM_ID, {
        plafon: plafonOverride ?? undefined,
        tenor: tenorOverride ?? undefined,
      }),
      getTransactions({ umkmId: UMKM_ID }),
    ]);

    setHealth(healthData);
    setSummary(summaryData);
    setTransactions(txData.transactions || []);

    if (plafonOverride === null && summaryData?.profile?.target_plafon) {
      setSimPlafon(Number(summaryData.profile.target_plafon));
    }
    if (tenorOverride === null && summaryData?.profile?.target_tenor) {
      setSimTenor(Number(summaryData.profile.target_tenor));
    }
  }, []);

  const reloadAll = useCallback(
    async (plafonOverride = simPlafon, tenorOverride = simTenor) => {
      setLoading(true);
      setError('');
      try {
        await loadWorkspace(plafonOverride, tenorOverride);
      } catch (err) {
        setError(err.message || 'Gagal memuat data SiagaKur dari server.');
      } finally {
        setLoading(false);
      }
    },
    [loadWorkspace, simPlafon, simTenor]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        await loadWorkspace(null, null);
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
  }, [loadWorkspace]);

  async function handleSimulationChange(nextPlafon, nextTenor) {
    setSimPlafon(nextPlafon);
    setSimTenor(nextTenor);
    const requestId = ++simRequestIdRef.current;
    setSimulating(true);
    setError('');

    try {
      const updatedSummary = await getUmkmSummary(UMKM_ID, {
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
    await loadWorkspace(simPlafon, simTenor);
    setStatusNotice(`Transaksi "${rawText}" berhasil disimpan ke pembukuan.`);
  }

  async function handleReclassifyTransaction(txId, payload) {
    await updateTransaction(txId, payload);
    await loadWorkspace(simPlafon, simTenor);
    setStatusNotice(`Transaksi #${txId} selesai diverifikasi dan skor KUR diperbarui oleh SQL.`);
  }

  async function handleRunAudit() {
    setAuditing(true);
    setError('');
    try {
      const auditResult = await runAgentAudit({
        umkmId: UMKM_ID,
        requestedPlafon: simPlafon,
        requestedTenor: simTenor,
      });
      await loadWorkspace(simPlafon, simTenor);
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
    <div className="min-h-screen bg-[#F7F5F0] text-[#18221F]">
      <WorkspaceHeader
        health={health}
        profile={summary?.profile}
        evaluation={summary?.evaluation}
      />

      <main id="main-workspace" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {statusNotice && (
          <div
            role="status"
            aria-live="polite"
            className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#0F5132]/40 bg-[#E7F3EC] px-4 py-3 text-sm font-medium text-[#0B3D26]"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice('')}
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#0F5132]/40 bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#0B3D26] hover:bg-[#F7F5F0]"
            >
              Tutup
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#B91C1C] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#7F1D1D]"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => reloadAll(simPlafon, simTenor)}
              className="inline-flex min-h-[44px] items-center rounded-md bg-[#B91C1C] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#7F1D1D]"
            >
              Muat Ulang Data
            </button>
          </div>
        )}

        {loading && !summary ? (
          <div className="rounded-lg border border-[#DDD7CC] bg-[#FFFFFF] p-8 text-center">
            <p className="text-sm font-semibold text-[#18221F]">
              Memuat data pembukuan dan evaluasi SQL SiagaKur...
            </p>
            <p className="mt-1 text-xs text-[#4A5550]">
              Menghubungkan ke PostgreSQL dan memeriksa status layanan agen.
            </p>
          </div>
        ) : !summary ? (
          <div className="rounded-lg border border-[#DDD7CC] bg-[#FFFFFF] p-8 text-center">
            <p className="text-sm font-semibold text-[#18221F]">
              Data UMKM belum tersedia.
            </p>
            <p className="mt-1 text-xs text-[#4A5550]">
              Pastikan server backend berjalan dan skema database sudah terpasang.
            </p>
            <button
              type="button"
              onClick={() => reloadAll(null, null)}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-[#0F5132] px-4 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B3D26]"
            >
              Coba Muat Ulang
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 space-y-6 lg:col-span-7">
              <QuickBookkeepingPanel
                umkmId={UMKM_ID}
                transactions={transactions}
                onTransactionCreated={handleTransactionCreated}
                onJumpToReview={handleJumpToReview}
              />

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

            <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <KurSimulationPanel
                evaluation={summary.evaluation}
                simPlafon={simPlafon}
                simTenor={simTenor}
                simulating={simulating}
                onChangeSimulation={handleSimulationChange}
              />

              <BankDossierCard
                dossier={summary.dossier}
                latestProposal={summary.latest_proposal}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="no-print border-t border-[#DDD7CC] bg-[#FFFFFF] py-4">
        <div className="mx-auto max-w-7xl px-4 text-xs text-[#4A5550] sm:px-6 lg:px-8">
          SiagaKur: Pembukuan dan Audit Kesiapan KUR UMKM. Seluruh kalkulasi finansial dieksekusi deterministik oleh PostgreSQL Stored Functions.
        </div>
      </footer>
    </div>
  );
}
