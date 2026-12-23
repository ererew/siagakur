import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  askAssistant,
  clearAssistantMessages,
  getAssistantMessages,
} from '../api/client.js';
import { navigateTo } from '../lib/router.js';
import { formatRelativeTimeId } from '../utils/formatters.js';

const QUICK_PROMPTS = [
  'Kenapa skor KUR saya saat ini segini?',
  'Berapa plafon KUR aman untuk usaha saya?',
  'Cek transaksi pribadi (prive) yang perlu ditinjau',
  'Apakah usaha saya sudah kena PPh Final 0,5%?',
];

export default function SiagaAssistantWidget({
  umkmId,
  businessName = '',
  simPlafon = null,
  simTenor = null,
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');

  const launcherRef = useRef(null);
  const inputRef = useRef(null);
  const listEndRef = useRef(null);

  useEffect(() => {
    if (!open || !umkmId) return undefined;

    let cancelled = false;
    setLoadingHistory(true);
    setError('');

    getAssistantMessages(umkmId)
      .then((res) => {
        if (!cancelled) {
          setMessages(Array.isArray(res?.messages) ? res.messages : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Gagal memuat riwayat percakapan Asisten Siaga.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, umkmId]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => clearTimeout(timer);
  }, [open, messages.length, sending]);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        launcherRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  async function submitQuestion(rawText) {
    const cleaned = String(rawText || '').trim();
    if (!cleaned || sending || !umkmId) return;

    setSending(true);
    setError('');
    setQuestion('');

    const optimisticUser = {
      id: `temp-user-${Date.now()}`,
      role: 'user',
      content: cleaned,
      source: 'USER',
      suggested_actions: [],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await askAssistant({
        umkm_id: umkmId,
        question: cleaned,
        plafon: simPlafon ? Number(simPlafon) : null,
        tenor: simTenor ? Number(simTenor) : null,
      });

      setMessages((prev) => {
        const withoutTemp = prev.filter((item) => item.id !== optimisticUser.id);
        return [...withoutTemp, res.user_message, res.assistant_message];
      });
    } catch (err) {
      setMessages((prev) => prev.filter((item) => item.id !== optimisticUser.id));
      setQuestion(cleaned);
      setError(err.message || 'Asisten Siaga belum dapat memproses pertanyaan Anda.');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitQuestion(question);
  }

  async function handleClearHistory() {
    if (!umkmId || clearing || messages.length === 0) return;
    setClearing(true);
    setError('');
    try {
      await clearAssistantMessages(umkmId);
      setMessages([]);
    } catch (err) {
      setError(err.message || 'Gagal menghapus riwayat percakapan.');
    } finally {
      setClearing(false);
    }
  }

  function handleActionClick(action) {
    if (!action) return;
    if (action.targetType === 'route' && action.target) {
      setOpen(false);
      navigateTo(action.target);
      return;
    }
    if (action.targetType === 'section' && action.target) {
      if (window.location.pathname !== '/workspace') {
        navigateTo('/workspace');
      }
      setOpen(false);
      setTimeout(() => {
        const el = document.getElementById(action.target);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  }

  return (
    <div className="no-print">
      {/* Tombol Peluncur Mengambang */}
      {!open && (
        <motion.button
          ref={launcherRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="siaga-assistant-dialog"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="clearday-float-shadow siaga-glossy-btn fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap rounded-full pl-4 pr-5 text-[14px] font-bold text-[#0C1B33] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 active:scale-[0.97] sm:bottom-6 sm:right-6"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0C1B33]/18 text-[#0C1B33]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5v5A2.5 2.5 0 0 1 13.5 13H9l-3.5 3v-3H6.5A2.5 2.5 0 0 1 4 10.5v-5Z" />
            </svg>
          </span>
          <span>Asisten Siaga</span>
        </motion.button>
      )}

      {/* Panel Percakapan Asisten Siaga */}
      <AnimatePresence>
        {open && (
          <motion.section
            id="siaga-assistant-dialog"
            role="dialog"
            aria-label="Asisten Siaga Pendamping KUR UMKM"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="clearday-float-shadow fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex max-h-[min(78vh,600px)] flex-col overflow-hidden rounded-[20px] border border-[#8FB4E3]/30 bg-[#16294A]/95 ring-1 ring-[#27406B] backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 border-b border-[#27406B] bg-[#0C1B33] px-4 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-[#6EE7B7]"
                  />
                  <h2 className="truncate text-[17px] font-bold text-[#EEF1F6]">
                    Asisten Siaga
                  </h2>
                </div>
                <p className="mt-0.5 truncate text-[12px] text-[#8793A8]">
                  {businessName
                    ? `Pendamping data kas ${businessName}`
                    : 'Tanya skor KUR, plafon aman, prive, atau pajak.'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    disabled={clearing}
                    className="inline-flex min-h-[40px] items-center rounded-full px-3 text-[12px] font-medium text-[#8793A8] transition-colors hover:bg-[#16294A] hover:text-[#EEF1F6]"
                  >
                    {clearing ? 'Menghapus...' : 'Bersihkan'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    launcherRef.current?.focus();
                  }}
                  aria-label="Tutup Asisten Siaga"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#27406B] bg-[#16294A] text-[#EEF1F6] transition-colors hover:bg-[#1F3963] hover:text-[#8FB4E3]"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    className="h-4 w-4"
                  >
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              </div>
            </header>

            {/* Daftar Pesan */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {loadingHistory ? (
                <p className="text-[13px] text-[#8793A8]">Memuat riwayat percakapan...</p>
              ) : messages.length === 0 ? (
                <div className="rounded-[16px] border border-[#27406B] bg-[#0C1B33] p-3.5 text-[13px] leading-[1.55] text-[#EEF1F6]">
                  <p className="font-semibold">Halo, saya Asisten Siaga</p>
                  <p className="mt-1 text-[#8793A8]">
                    Tanyakan rincian skor KUR, batas plafon aman, transaksi pribadi (prive), atau
                    estimasi PPh Final 0,5% berdasarkan catatan kas usaha Anda
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const actions = Array.isArray(msg.suggested_actions)
                    ? msg.suggested_actions
                    : [];
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[90%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed tabular-nums ${
                          isUser
                            ? 'bg-[#8FB4E3] font-medium text-[#0C1B33]'
                            : 'border border-[#27406B] bg-[#0C1B33] text-[#EEF1F6]'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>

                        {!isUser && actions.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {actions.map((act) => (
                              <button
                                key={`${msg.id}-${act.label}`}
                                type="button"
                                onClick={() => handleActionClick(act)}
                                className="inline-flex min-h-[34px] items-center rounded-[8px] border border-[#8FB4E3]/40 bg-[#16294A] px-3 text-[12px] font-semibold text-[#8FB4E3] transition-colors hover:bg-[#1F3963] hover:text-[#EEF1F6]"
                              >
                                {act.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {!isUser && msg.source && (
                          <details className="mt-2 text-[12px] text-[#8793A8]">
                            <summary className="inline-flex items-center font-medium hover:text-[#EEF1F6]">
                              Detail Teknis
                            </summary>
                            <p className="mt-0.5 font-mono text-[#8793A8]">
                              Sumber jawaban: {msg.source} | {formatRelativeTimeId(msg.created_at)}
                            </p>
                          </details>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex items-start">
                  <div className="rounded-[16px] border border-[#27406B] bg-[#0C1B33] px-3.5 py-2.5 text-[13px] text-[#8793A8]">
                    Asisten Siaga sedang memeriksa ringkasan kas Anda...
                  </div>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Pertanyaan Cepat */}
            <div className="border-t border-[#27406B] bg-[#0C1B33] px-4 py-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => submitQuestion(prompt)}
                    className="inline-flex min-h-[34px] items-center rounded-full border border-[#27406B] bg-[#16294A] px-3 py-1 text-left text-[12px] font-medium text-[#EEF1F6] transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1F3963] hover:text-[#8FB4E3] disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Pertanyaan */}
            <form
              onSubmit={handleFormSubmit}
              className="border-t border-[#27406B] bg-[#16294A] p-3"
            >
              {error && (
                <p role="alert" className="mb-2 text-[12px] font-medium text-[#FCA5A5]">
                  {error}
                </p>
              )}
              <div className="flex items-center gap-2">
                <label htmlFor="siaga-assistant-input" className="sr-only">
                  Tulis pertanyaan untuk Asisten Siaga
                </label>
                <input
                  id="siaga-assistant-input"
                  ref={inputRef}
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Tanya skor KUR, plafon aman, atau prive..."
                  maxLength={500}
                  disabled={sending}
                  className="h-11 min-w-0 flex-1 rounded-full border border-[#27406B] bg-[#0C1B33] px-4 text-[14px] text-[#EEF1F6] placeholder:text-[#8793A8] focus:border-2 focus:border-[#8FB4E3]"
                />
                <button
                  type="submit"
                  disabled={sending || !question.trim()}
                  className="clearday-btn-primary inline-flex h-11 shrink-0 items-center justify-center rounded-full px-4 text-[14px] font-bold disabled:opacity-50"
                >
                  Kirim
                </button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
