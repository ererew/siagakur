import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppLink } from '../lib/router.js';
import {
  AUDIT_STEP_LABELS,
  PROPOSAL_STATUS_META,
  SOURCE_META,
  formatDateId,
  formatDateTimeId,
  formatIdr,
} from '../utils/formatters.js';

const TENOR_OPTIONS = [12, 18, 24, 36, 48, 60];

function ArrowGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function SpinnerGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4 animate-spin"
    >
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M17 10a7 7 0 0 0-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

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
  const logButtonRefs = useRef([]);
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
      label: 'Evaluasi Arus Kas',
      done: Boolean(latestProposal),
    },
    {
      id: 'ANOMALY_CHECK',
      label: 'Deteksi Prive dan Anomali',
      done: Boolean(latestProposal),
    },
    {
      id: 'NARRATIVE_GENERATION',
      label: 'Ringkasan Evaluasi',
      done: Boolean(latestProposal),
    },
    {
      id: 'PENDING_HUMAN',
      label: 'Persetujuan Pemilik',
      active: isPendingHuman,
      done: isApproved,
    },
    {
      id: 'APPROVED',
      label: 'Dossier Siap-Bank Terbit',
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
      className="no-print siaga-glossy-card rounded-[20px] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2
            id="heading-hitl"
            className="siaga-section-h2"
          >
            Audit Kelayakan dan Persetujuan Pemilik
          </h2>
          <p className="mt-1.5 max-w-[65ch] text-[14px] leading-relaxed text-[#8793A8] sm:text-[15px]">
            Sistem menandai transaksi meragukan dan menunggu konfirmasi Anda sebelum membuka dossier bank.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAudit}
          disabled={auditing}
          className={
            isPendingHuman
              ? 'inline-flex h-12 w-full shrink-0 items-center justify-center rounded-[10px] border border-[#27406B] bg-[#0C1B33] px-6 text-[15px] font-semibold text-[#EEF1F6] transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1F3963] disabled:opacity-50 sm:w-auto'
              : 'clearday-btn-primary group inline-flex h-12 w-full shrink-0 items-center justify-between gap-4 rounded-[10px] pl-5 pr-2 text-[15px] font-bold sm:w-auto'
          }
        >
          <span className="inline-flex items-center gap-2">
            {auditing && isPendingHuman && <SpinnerGlyph />}
            {auditing
              ? 'Menjalankan Audit'
              : isPendingHuman
                ? 'Audit Ulang KUR'
                : 'Jalankan Audit KUR'}
          </span>
          {!isPendingHuman && (
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-[#0C1B33] text-[#8FB4E3]"
            >
              {auditing ? <SpinnerGlyph /> : <ArrowGlyph />}
            </span>
          )}
        </button>
      </div>

      {panelError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-[14px] border border-[#FCA5A5]/30 bg-[#3D1522] px-4 py-3 text-[13px] font-medium text-[#FCA5A5]"
        >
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
          <span>{panelError}</span>
        </div>
      )}

      {/* Alur Status PENDING_HUMAN -> APPROVED */}
      <div className="mt-6 border-t border-[#27406B] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold text-[#EEF1F6]">Tahapan Persetujuan Berkas</h3>
          {latestProposal ? (
            <span
              className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-medium ${
                (PROPOSAL_STATUS_META[latestProposal.status] || PROPOSAL_STATUS_META.PENDING_HUMAN)
                  .badgeClass
              }`}
            >
              {(PROPOSAL_STATUS_META[latestProposal.status] || PROPOSAL_STATUS_META.PENDING_HUMAN).shortLabel}
            </span>
          ) : (
            <span className="inline-flex h-7 items-center rounded-full border border-[#27406B] bg-[#0C1B33] px-3 text-[13px] font-medium text-[#8793A8]">
              Belum Diaudit
            </span>
          )}
        </div>

        <ol className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {pipelineStages.map((stage, index) => {
            const num = String(index + 1).padStart(2, '0');
            let cardClass = 'border-[#27406B] bg-[#0C1B33] text-[#8793A8]';
            let discClass = 'bg-[#16294A] text-[#8793A8]';
            let stateText = 'Menunggu';

            if (stage.done) {
              cardClass = 'border-[#34D399]/30 bg-[#0D3B2E]/75 text-[#6EE7B7]';
              discClass = 'bg-[#6EE7B7] text-[#0C1B33]';
              stateText = 'Selesai';
            } else if (stage.active) {
              cardClass = 'border-[#8FB4E3]/55 bg-[#1F3963] text-[#EEF1F6]';
              discClass = 'bg-[#8FB4E3] text-[#0C1B33]';
              stateText = 'Menunggu Anda';
            }

            return (
              <li key={stage.id} className={`min-w-0 rounded-[14px] border p-3.5 ${cardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums ${discClass}`}
                  >
                    {num}
                  </span>
                  <span className="truncate text-[12px] font-medium">{stateText}</span>
                </div>
                <p className="mt-2 break-words text-[13px] font-semibold leading-snug">{stage.label}</p>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Daftar transaksi meragukan / prive */}
      <div className="mt-6 border-t border-[#27406B] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold text-[#EEF1F6]">
            Transaksi Meragukan dan Prive ({flaggedTransactions.length})
          </h3>
          {flaggedTransactions.length > 0 && (
            <span className="text-[13px] font-medium text-[#8FB4E3]">
              Reklasifikasi dan konfirmasi agar skor KUR terhitung bersih
            </span>
          )}
        </div>

        {flaggedTransactions.length === 0 ? (
          <div className="mt-3 rounded-[14px] border border-[#34D399]/30 bg-[#0D3B2E] px-4 py-3 text-[14px] font-medium text-[#6EE7B7]">
            Seluruh transaksi yang ditandai sudah ditinjau pemilik usaha.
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
                  className="rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-4"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <p className="text-[15px] font-semibold text-[#EEF1F6]">{tx.raw_text}</p>
                    <span className="text-[15px] font-semibold text-[#EEF1F6] tabular-nums">
                      {formatIdr(tx.amount)}
                    </span>
                  </div>

                  <p className="mt-1 text-[13px] text-[#8793A8]">
                    Alasan tanda agen: {tx.flag_reason || 'Terdeteksi transaksi pribadi atau belum jelas.'} ({formatDateId(tx.tx_date)})
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`flagged-type-${tx.id}`}
                        className="block text-[13px] font-medium text-[#EEF1F6]"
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
                        className="mt-1.5 h-11 w-full rounded-[14px] border border-[#27406B] bg-[#16294A] px-3 text-[13px] font-medium text-[#EEF1F6] hover:border-[#8FB4E3]/55 focus:border-2 focus:border-[#8FB4E3]"
                      >
                        <option value="PRIVE">Pengeluaran Pribadi (Prive)</option>
                        <option value="EXPENSE">Beban Operasional Usaha</option>
                        <option value="INCOME">Pemasukan Usaha</option>
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`flagged-cat-${tx.id}`}
                        className="block text-[13px] font-medium text-[#EEF1F6]"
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
                        className="mt-1.5 h-11 w-full rounded-[14px] border border-[#27406B] bg-[#16294A] px-3 text-[13px] text-[#EEF1F6] hover:border-[#8FB4E3]/55 focus:border-2 focus:border-[#8FB4E3]"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <button
                        type="button"
                        disabled={isSavingThis}
                        onClick={() => handleConfirmFlagged(tx.id)}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#8FB4E3] px-4 text-[13px] font-bold text-[#0C1B33] transition-[transform,background-color] duration-150 hover:bg-[#A8C6ED] active:scale-[0.985] disabled:bg-[#16294A] disabled:text-[#8793A8]"
                      >
                        {isSavingThis && <SpinnerGlyph />}
                        <span>{isSavingThis ? 'Menyimpan' : 'Konfirmasi dan Verifikasi'}</span>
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
      <div className="mt-6 border-t border-[#27406B] pt-5">
        <h3 className="text-[17px] font-bold text-[#EEF1F6]">
          Proposal Audit dan Keputusan Pemilik
        </h3>

        {!latestProposal ? (
          <div className="mt-3 rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-5 text-[14px] text-[#8793A8]">
            Belum ada proposal audit. Klik <strong className="text-[#EEF1F6]">Jalankan Audit KUR</strong> di atas untuk memulai pemeriksaan berkas.
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            <div className="rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-medium tabular-nums text-[#8793A8]">
                  Proposal #{latestProposal.id} | {formatDateTimeId(latestProposal.created_at)}
                </span>
                <span
                  className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${
                    (SOURCE_META[latestProposal.narrative_source] || SOURCE_META.RULE_FALLBACK)
                      .badgeClass
                  }`}
                >
                  {(SOURCE_META[latestProposal.narrative_source] || SOURCE_META.RULE_FALLBACK).label}
                </span>
              </div>

              <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[#EEF1F6]">
                {latestProposal.ai_narrative}
              </p>

              <details className="mt-3 text-[12px] text-[#8793A8]">
                <summary className="inline-flex items-center font-medium text-[#8793A8] hover:text-[#EEF1F6]">
                  Detail Teknis Proposal
                </summary>
                <p className="mt-1.5 rounded-[10px] border border-[#27406B] bg-[#16294A] px-3 py-2 font-mono text-[#8793A8]">
                  Status sistem: {latestProposal.status} | Sumber ringkasan: {latestProposal.narrative_source}
                </p>
              </details>

              {isPendingHuman && (
                <div className="mt-5 border-t border-[#27406B] pt-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="approve-plafon-input"
                        className="block text-[14px] font-medium text-[#EEF1F6]"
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
                        className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#16294A] px-4 text-[15px] font-medium text-[#EEF1F6] tabular-nums hover:border-[#8FB4E3]/55 focus:border-2 focus:border-[#8FB4E3]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="approve-tenor-select"
                        className="block text-[14px] font-medium text-[#EEF1F6]"
                      >
                        Finalisasi Tenor (Bulan)
                      </label>
                      <select
                        id="approve-tenor-select"
                        value={approvalTenor}
                        onChange={(e) => setApprovalTenor(e.target.value)}
                        className="mt-1.5 h-12 w-full rounded-[14px] border border-[#27406B] bg-[#16294A] px-4 text-[15px] text-[#EEF1F6] hover:border-[#8FB4E3]/55 focus:border-2 focus:border-[#8FB4E3]"
                      >
                        {TENOR_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t} Bulan
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[13px] text-[#8793A8]">
                      Persetujuan Anda memperbarui skor terbaru dan langsung membuka Dossier Siap-Bank.
                    </p>
                    <button
                      type="button"
                      disabled={approving}
                      onClick={handleApproveClick}
                      className="clearday-btn-primary group inline-flex h-12 w-full shrink-0 items-center justify-between gap-4 rounded-[10px] pl-5 pr-2 text-[15px] font-bold sm:w-auto"
                    >
                      <span>{approving ? 'Memproses Persetujuan' : 'Setujui Dossier KUR'}</span>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-[#0C1B33] text-[#8FB4E3]"
                      >
                        {approving ? <SpinnerGlyph /> : <ArrowGlyph />}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {isApproved && (
                <div className="mt-4 space-y-3 rounded-[14px] border border-[#34D399]/30 bg-[#0D3B2E] p-3.5 text-[13px] font-medium text-[#6EE7B7]">
                  <p>
                    Disetujui pemilik usaha pada {formatDateTimeId(latestProposal.approved_at)}. Dossier Siap-Bank telah dibuka.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('bank-dossier-section')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] bg-[#6EE7B7] px-4 text-[13px] font-bold text-[#0C1B33] transition-colors hover:bg-[#A7F3D0]"
                    >
                      Lihat &amp; Cetak Dossier PDF
                    </button>
                    <AppLink
                      to="/workspace/profil"
                      className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] border border-[#6EE7B7]/35 bg-[#0C1B33] px-4 text-[13px] font-semibold text-[#6EE7B7] transition-colors hover:bg-[#16294A]"
                    >
                      Atur Izin Akses Bank
                    </AppLink>
                  </div>
                </div>
              )}
            </div>

            {/* Jejak agent_audit_logs dalam accordion Detail Teknis */}
            <details className="rounded-[14px] border border-[#27406B] bg-[#0C1B33] p-4">
              <summary className="flex min-h-[40px] items-center justify-between gap-3 px-2 text-[14px] font-medium text-[#EEF1F6]">
                <span className="min-w-0">Detail Teknis &amp; Jejak Audit ({auditLogs.length} langkah)</span>
                <span className="shrink-0 whitespace-nowrap text-[12px] text-[#8793A8]">Buka rincian</span>
              </summary>

              {auditLogs.length === 0 ? (
                <p className="px-2 pb-2 pt-1 text-[13px] text-[#8793A8]">Belum ada log eksekusi.</p>
              ) : (
                <ol className="mt-2 space-y-2">
                  {auditLogs.map((log, index) => {
                    const sourceMeta = SOURCE_META[log.source] || SOURCE_META.SYSTEM;
                    const isExpanded = expandedLogId === log.id;
                    const stepLabel = AUDIT_STEP_LABELS[log.step_name] || log.step_name;
                    const stepNum = String(index + 1).padStart(2, '0');

                    return (
                      <li
                        key={log.id}
                        className={`relative overflow-hidden rounded-[14px] border border-[#27406B] bg-[#16294A] ${
                          isExpanded ? 'ring-1 ring-[#8FB4E3]/45' : ''
                        }`}
                      >
                        {isExpanded && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 left-0 w-0.5 bg-[#8FB4E3]"
                          />
                        )}

                        <button
                          ref={(el) => {
                            logButtonRefs.current[index] = el;
                          }}
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                          onKeyDown={(e) => {
                            if (auditLogs.length <= 1) return;
                            let nextIndex = null;
                            if (e.key === 'ArrowDown') nextIndex = (index + 1) % auditLogs.length;
                            else if (e.key === 'ArrowUp')
                              nextIndex = (index - 1 + auditLogs.length) % auditLogs.length;
                            else if (e.key === 'Home') nextIndex = 0;
                            else if (e.key === 'End') nextIndex = auditLogs.length - 1;
                            if (nextIndex !== null) {
                              e.preventDefault();
                              logButtonRefs.current[nextIndex]?.focus();
                            }
                          }}
                          className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-200 hover:bg-[#1B3259]"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span
                              className={`shrink-0 text-[14px] font-medium tabular-nums ${
                                isExpanded ? 'text-[#8FB4E3]' : 'text-[#8793A8]'
                              }`}
                            >
                              {stepNum}
                            </span>
                            <div className="min-w-0">
                              <p className="break-words text-[15px] font-semibold text-[#EEF1F6]">{stepLabel}</p>
                              <p className="mt-0.5 break-words font-mono text-[12px] text-[#8793A8] tabular-nums">
                                {log.step_name} | {log.step_status} | {log.latency_ms} ms
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5">
                            <span
                              className={`hidden h-6 items-center rounded-full px-2.5 text-[12px] font-medium sm:inline-flex ${sourceMeta.badgeClass}`}
                            >
                              {sourceMeta.label}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`clearday-ease inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200 ${
                                isExpanded
                                  ? 'bg-[#8FB4E3] text-[#0C1B33]'
                                  : 'bg-[#0C1B33] text-[#EEF1F6]'
                              }`}
                            >
                              <svg
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                className={`clearday-ease h-4 w-4 transition-transform duration-300 ${
                                  isExpanded ? 'rotate-[135deg]' : ''
                                }`}
                              >
                                <path d="M8 3v10M3 8h10" />
                              </svg>
                            </span>
                          </div>
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              key={`log-body-${log.id}`}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 pb-4 sm:pl-12">
                                <div className="mb-2 flex sm:hidden">
                                  <span
                                    className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${sourceMeta.badgeClass}`}
                                  >
                                    {sourceMeta.label}
                                  </span>
                                </div>
                                <pre className="overflow-x-auto rounded-[10px] border border-[#27406B] bg-[#0C1B33] p-3 font-mono text-[12px] text-[#EEF1F6] tabular-nums">
                                  {JSON.stringify(log.payload_json, null, 2)}
                                </pre>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </li>
                    );
                  })}
                </ol>
              )}
            </details>
          </div>
        )}
      </div>
    </section>
  );
}
