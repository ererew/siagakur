import { useEffect, useState } from 'react';
import {
  AUDIT_STEP_LABELS,
  PROPOSAL_STATUS_META,
  SOURCE_META,
  formatDateId,
  formatDateTimeId,
  formatIdr,
} from '../utils/formatters.js';

const TENOR_OPTIONS = [12, 18, 24, 36, 48, 60];

export default function AgentHitlPanel({
  flaggedTransactions = [],
  latestProposal,
  auditLogs = [],
  simPlafon,
  simTenor,
  auditing,
  approving,
  onRunAudit,
  onReclassifyTransaction,
  onApproveProposal,
}) {
  const [edits, setEdits] = useState({});
  const [savingTxId, setSavingTxId] = useState(null);
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [approvalPlafon, setApprovalPlafon] = useState('');
  const [approvalTenor, setApprovalTenor] = useState('');
  const [panelError, setPanelError] = useState('');

  useEffect(() => {
    const initialEdits = {};
    for (const tx of flaggedTransactions) {
      initialEdits[tx.id] = {
        tx_type: tx.tx_type,
        category: tx.category,
      };
    }
    setEdits(initialEdits);
  }, [flaggedTransactions]);

  useEffect(() => {
    if (latestProposal) {
      setApprovalPlafon(String(Math.round(Number(latestProposal.requested_plafon || simPlafon || 25000000))));
      setApprovalTenor(String(Number(latestProposal.requested_tenor || simTenor || 24)));
    } else if (simPlafon && simTenor) {
      setApprovalPlafon(String(Math.round(Number(simPlafon))));
      setApprovalTenor(String(Number(simTenor)));
    }
  }, [latestProposal, simPlafon, simTenor]);

  const proposalStatus = latestProposal?.status || null;
  const isPendingHuman = proposalStatus === 'PENDING_HUMAN';
  const isApproved = proposalStatus === 'APPROVED';

  const pipelineStages = [
    {
      id: 'SQL_EVALUATION',
      label: 'Evaluasi SQL Deterministik',
      done: Boolean(latestProposal),
    },
    {
      id: 'ANOMALY_CHECK',
      label: 'Deteksi Prive dan Anomali',
      done: Boolean(latestProposal),
    },
    {
      id: 'NARRATIVE_GENERATION',
      label: `Narasi Evaluasi (${latestProposal?.narrative_source || 'Menunggu'})`,
      done: Boolean(latestProposal),
    },
    {
      id: 'PENDING_HUMAN',
      label: 'Gerbang Persetujuan Pemilik (PENDING_HUMAN)',
      active: isPendingHuman,
      done: isApproved,
    },
    {
      id: 'APPROVED',
      label: 'Dossier Siap-Bank Terbit (APPROVED)',
      done: isApproved,
    },
  ];

  async function handleConfirmFlagged(txId) {
    const itemEdit = edits[txId];
    if (!itemEdit || !itemEdit.category.trim()) {
      setPanelError('Kategori transaksi tidak boleh kosong saat konfirmasi.');
      return;
    }

    setSavingTxId(txId);
    setPanelError('');
    try {
      await onReclassifyTransaction(txId, {
        tx_type: itemEdit.tx_type,
        category: itemEdit.category.trim(),
        is_flagged: false,
        reviewed_by_human: true,
      });
    } catch (err) {
      setPanelError(err.message || 'Gagal memperbarui klasifikasi transaksi.');
    } finally {
      setSavingTxId(null);
    }
  }

  async function handleApproveClick() {
    if (!latestProposal) return;
    const numericPlafon = Number(approvalPlafon);
    const numericTenor = Number.parseInt(approvalTenor, 10);

    if (!Number.isFinite(numericPlafon) || numericPlafon <= 0) {
      setPanelError('Plafon persetujuan harus angka positif.');
      return;
    }
    if (!Number.isInteger(numericTenor) || numericTenor < 6 || numericTenor > 60) {
      setPanelError('Tenor persetujuan harus antara 6 hingga 60 bulan.');
      return;
    }

    setPanelError('');
    try {
      await onApproveProposal(latestProposal.id, {
        requestedPlafon: numericPlafon,
        requestedTenor: numericTenor,
      });
    } catch (err) {
      setPanelError(err.message || 'Gagal menyetujui dossier KUR.');
    }
  }

  return (
    <section
      id="panel-hitl"
      aria-labelledby="heading-hitl"
      className="no-print rounded-lg border border-[#DDD7CC] bg-[#FFFFFF] p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="heading-hitl" className="text-lg font-bold text-[#18221F]">
            Audit Agen dan Persetujuan Pemilik (HITL)
          </h2>
          <p className="mt-1 text-sm text-[#4A5550]">
            Agen menghitung metrik via SQL, menandai transaksi meragukan, dan berhenti di status PENDING_HUMAN sampai Anda menyetujuinya.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAudit}
          disabled={auditing}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-[#0F5132] px-4 py-2 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
        >
          {auditing ? 'Menjalankan Audit...' : 'Jalankan Audit KUR'}
        </button>
      </div>

      {panelError && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-[#B91C1C] bg-[#FEE2E2] px-3.5 py-2.5 text-sm font-medium text-[#7F1D1D]"
        >
          {panelError}
        </div>
      )}

      {/* Alur status PENDING_HUMAN -> APPROVED */}
      <div className="mt-5 border-t border-[#DDD7CC] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#18221F]">Alur Status Audit Agen</h3>
          {latestProposal ? (
            <span
              className={`inline-flex rounded-sm px-2.5 py-1 font-mono text-xs font-semibold ${
                (PROPOSAL_STATUS_META[latestProposal.status] || PROPOSAL_STATUS_META.PENDING_HUMAN)
                  .badgeClass
              }`}
            >
              {latestProposal.status}
            </span>
          ) : (
            <span className="inline-flex rounded-sm border border-[#8C857B]/50 bg-[#F2EFE9] px-2.5 py-1 font-mono text-xs font-medium text-[#4A5550]">
              BELUM DIAUDIT
            </span>
          )}
        </div>

        <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {pipelineStages.map((stage, index) => {
            let stateStyle = 'border-[#DDD7CC] bg-[#F7F5F0] text-[#4A5550]';
            let stateLabel = 'Menunggu';
            if (stage.done) {
              stateStyle = 'border-[#0F5132]/40 bg-[#E7F3EC] text-[#0B3D26]';
              stateLabel = 'Selesai';
            } else if (stage.active) {
              stateStyle = 'border-[#B45309] bg-[#FEF3C7] text-[#78350F]';
              stateLabel = 'Menunggu Anda';
            }

            return (
              <li
                key={stage.id}
                className={`rounded-md border px-3 py-2.5 text-xs ${stateStyle}`}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[11px] font-semibold">
                  <span>Tahap {index + 1}</span>
                  <span>{stateLabel}</span>
                </div>
                <p className="mt-1 font-semibold leading-snug">{stage.label}</p>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Daftar transaksi meragukan / prive untuk reklasifikasi */}
      <div className="mt-5 border-t border-[#DDD7CC] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#18221F]">
            Transaksi Meragukan dan Prive ({flaggedTransactions.length})
          </h3>
          {flaggedTransactions.length > 0 && (
            <span className="text-xs font-semibold text-[#78350F]">
              Reklasifikasi dan konfirmasi agar skor KUR terhitung bersih
            </span>
          )}
        </div>

        {flaggedTransactions.length === 0 ? (
          <div className="mt-3 rounded-md border border-[#0F5132]/30 bg-[#E7F3EC] px-3.5 py-3 text-sm text-[#0B3D26]">
            Seluruh transaksi berstatus flag sudah ditinjau pemilik usaha.
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {flaggedTransactions.map((tx) => {
              const draftEdit = edits[tx.id] || {
                tx_type: tx.tx_type,
                category: tx.category,
              };
              const isSavingThis = savingTxId === tx.id;

              return (
                <li
                  key={tx.id}
                  className="rounded-md border border-[#B45309] bg-[#FEF3C7]/45 p-3.5"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <p className="text-sm font-semibold text-[#18221F]">{tx.raw_text}</p>
                    <span className="font-mono text-sm font-bold text-[#18221F] tabular-nums">
                      {formatIdr(tx.amount)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#78350F]">
                    Alasan tanda agen: {tx.flag_reason || 'Terdeteksi transaksi pribadi atau belum jelas.'} ({formatDateId(tx.tx_date)})
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`flagged-type-${tx.id}`}
                        className="block text-xs font-semibold text-[#18221F]"
                      >
                        Klasifikasi Ulang Tipe
                      </label>
                      <select
                        id={`flagged-type-${tx.id}`}
                        value={draftEdit.tx_type}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [tx.id]: { ...draftEdit, tx_type: e.target.value },
                          }))
                        }
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#18221F]"
                      >
                        <option value="PRIVE">PRIVE (Pribadi)</option>
                        <option value="EXPENSE">EXPENSE (Beban Usaha)</option>
                        <option value="INCOME">INCOME (Pemasukan)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`flagged-cat-${tx.id}`}
                        className="block text-xs font-semibold text-[#18221F]"
                      >
                        Kategori Terverifikasi
                      </label>
                      <input
                        id={`flagged-cat-${tx.id}`}
                        type="text"
                        value={draftEdit.category}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [tx.id]: { ...draftEdit, category: e.target.value },
                          }))
                        }
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 text-xs text-[#18221F]"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <button
                        type="button"
                        disabled={isSavingThis}
                        onClick={() => handleConfirmFlagged(tx.id)}
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#18221F] px-3 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0F5132] disabled:opacity-60"
                      >
                        {isSavingThis ? 'Menyimpan...' : 'Konfirmasi dan Verifikasi'}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Proposal & Tombol Persetujuan Pemilik */}
      <div className="mt-5 border-t border-[#DDD7CC] pt-4">
        <h3 className="text-sm font-bold text-[#18221F]">Proposal Audit dan Keputusan Pemilik</h3>

        {!latestProposal ? (
          <div className="mt-3 rounded-md border border-[#DDD7CC] bg-[#F7F5F0] p-4 text-sm text-[#4A5550]">
            Belum ada proposal audit. Klik tombol <strong className="text-[#18221F]">Jalankan Audit KUR</strong> di kanan atas panel ini untuk membuat proposal baru pada status <span className="font-mono font-semibold text-[#18221F]">PENDING_HUMAN</span>.
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            <div className="rounded-md border border-[#DDD7CC] bg-[#F7F5F0] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#4A5550]">
                  Proposal #{latestProposal.id} | Dibuat {formatDateTimeId(latestProposal.created_at)}
                </span>
                <span
                  className={`inline-flex rounded-sm px-2 py-0.5 font-mono text-xs font-semibold ${
                    (SOURCE_META[latestProposal.narrative_source] || SOURCE_META.RULE_FALLBACK)
                      .badgeClass
                  }`}
                >
                  Narasi: {latestProposal.narrative_source}
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#18221F]">
                {latestProposal.ai_narrative}
              </p>

              {isPendingHuman && (
                <div className="mt-4 border-t border-[#DDD7CC] pt-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="approve-plafon-input"
                        className="block text-xs font-semibold text-[#18221F]"
                      >
                        Finalisasi Plafon Pengajuan (Rp)
                      </label>
                      <input
                        id="approve-plafon-input"
                        type="number"
                        min="1000000"
                        step="1"
                        value={approvalPlafon}
                        onChange={(e) => setApprovalPlafon(e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 font-mono text-sm text-[#18221F] tabular-nums"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="approve-tenor-select"
                        className="block text-xs font-semibold text-[#18221F]"
                      >
                        Finalisasi Tenor (Bulan)
                      </label>
                      <select
                        id="approve-tenor-select"
                        value={approvalTenor}
                        onChange={(e) => setApprovalTenor(e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#8C857B] bg-[#FFFFFF] px-3 py-2 text-sm text-[#18221F]"
                      >
                        {TENOR_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t} Bulan
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#4A5550]">
                      Persetujuan akan menghitung ulang skor dan DSR di PostgreSQL lalu membuka Dossier Siap-Bank.
                    </p>
                    <button
                      type="button"
                      disabled={approving}
                      onClick={handleApproveClick}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-[#0F5132] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
                    >
                      {approving ? 'Memproses Persetujuan...' : 'Setujui Dossier KUR'}
                    </button>
                  </div>
                </div>
              )}

              {isApproved && (
                <div className="mt-3 rounded-sm border border-[#0F5132]/40 bg-[#E7F3EC] px-3 py-2 text-xs font-semibold text-[#0B3D26]">
                  Disetujui pemilik usaha pada {formatDateTimeId(latestProposal.approved_at)}. Dossier Siap-Bank telah dibuka di panel kanan.
                </div>
              )}
            </div>

            {/* Jejak agent_audit_logs */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#4A5550]">
                Jejak Audit Agen ({auditLogs.length} langkah)
              </h4>

              {auditLogs.length === 0 ? (
                <p className="mt-2 text-xs text-[#4A5550]">Belum ada log eksekusi agen.</p>
              ) : (
                <ol className="mt-2 divide-y divide-[#DDD7CC] rounded-md border border-[#DDD7CC] bg-[#FFFFFF]">
                  {auditLogs.map((log) => {
                    const sourceMeta = SOURCE_META[log.source] || SOURCE_META.SYSTEM;
                    const isExpanded = expandedLogId === log.id;
                    const stepLabel = AUDIT_STEP_LABELS[log.step_name] || log.step_name;

                    return (
                      <li key={log.id} className="px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#18221F]">{stepLabel}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#4A5550]">
                              {log.step_name} | {log.step_status} | {log.latency_ms} ms
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold ${sourceMeta.badgeClass}`}
                            >
                              {sourceMeta.label}
                            </span>
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                              className="inline-flex min-h-[44px] items-center rounded-md border border-[#8C857B] px-2.5 py-1 text-xs font-medium text-[#18221F] hover:bg-[#F2EFE9]"
                            >
                              {isExpanded ? 'Tutup Detail' : 'Lihat Detail'}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <pre className="mt-2 overflow-x-auto rounded-sm bg-[#F7F5F0] p-2.5 font-mono text-[11px] text-[#18221F]">
                            {JSON.stringify(log.payload_json, null, 2)}
                          </pre>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
