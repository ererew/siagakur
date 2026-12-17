# PRD — SiagaKur (Pembukuan & Kesiapan KUR UMKM)

> Blueprint proyek **SiagaKur** untuk kompetisi **PADECO 2026** (periode karya baru: 17–23 Desember 2026).

---

## 1. Ringkasan Produk

**SiagaKur** adalah aplikasi web pembukuan cepat dan audit kesiapan Kredit Usaha Rakyat (KUR) untuk pelaku UMKM. Pengguna cukup mencatat transaksi menggunakan bahasa sehari-hari (mis. `"Jual katering 1.2jt"`, `"Ambil 200rb buat pulsa pribadi"`). Sistem memisahkan transaksi usaha dari pengeluaran pribadi (*prive*), menghitung kelayakan KUR secara deterministik di PostgreSQL, dan menjalankan agen AI dengan gerbang **Human-in-the-Loop (HITL)** sebelum menerbitkan ringkasan laporan siap-bank (*KUR Dossier*).

### Masalah yang Diselesaikan
1. Pembukuan UMKM sering berantakan dan mencampur keuangan usaha dengan keperluan pribadi (*prive*).
2. Pelaku UMKM kesulitan mengukur kelayakan KUR (skor kesiapan, DSR, plafon & tenor realistis) sebelum datang ke bank.
3. Penggunaan AI generatif secara mentah berisiko salah hitung (*hallucination*) pada angka finansial.

---

## 2. Arsitektur & Tech Stack

| Layer | Teknologi | Struktur Direktori |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + Tailwind CSS | `client/` |
| **Backend** | Node.js + Express + `pg` + `dotenv` + `cors` | `server/src/{routes,services,agent,lib}/` |
| **Database** | PostgreSQL lokal (`siagakur_db`), produksi di Neon/Render | `server/db/schema.sql`, `server/db/seed.sql` |
| **AI & Fallback** | Groq API (`llama-3.3-70b-versatile`) + Rule-Based Fallback | `server/src/agent/{groqClient,ruleFallback,kurOrchestrator}.js` |

### Prinsip Pemisahan Tanggung Jawab (Core Architecture Rule)
- **PostgreSQL Stored Functions (Deterministik):** Menangani **100%** perhitungan angka—omzet, beban operasional, total *prive*, laba bersih, rasio pencampuran dana pribadi, simulasi angsuran KUR (anuitas bunga efektif 6%/tahun), *Debt Service Ratio* (DSR %), Skor Kesiapan KUR (`0–100`), serta rekomendasi plafon & tenor.
- **Groq API (Bahasa Alami Saja):** Hanya dipakai untuk:
  1. Parsing teks natural transaksi menjadi JSON terstruktur.
  2. Menyusun narasi evaluasi & catatan rekomendasi dari hasil kalkulasi SQL.
  - **Dilarang keras** mengandalkan LLM untuk menghitung angka keuangan atau skor KUR.
- **Rule-Based Fallback:** Setiap panggilan Groq wajib memiliki timeout ketat (`GROQ_TIMEOUT_MS`, default `5000ms`). Jika Groq gagal, timeout, atau `GROQ_API_KEY` kosong, sistem otomatis jatuh ke `ruleFallback.js` dan menandai respons dengan `source: "RULE_FALLBACK"` (vs `"GROQ"`).

---

## 3. Skema Database Inti (`siagakur_db`)

### Tabel Utama
1. **`umkm_profiles`**: Profil usaha (nama usaha, pemilik, bidang usaha, target plafon KUR, target tenor bulan, bunga tahunan default `6.0%`).
2. **`transactions`**: Catatan transaksi (`raw_text`, `tx_type` [`INCOME` | `EXPENSE` | `PRIVE`], `category`, `amount`, `tx_date`, `is_flagged`, `flag_reason`, `parse_source` [`GROQ` | `RULE_FALLBACK`], `reviewed_by_human`).
3. **`kur_audit_proposals`**: Hasil audit agen & gerbang persetujuan (`umkm_id`, `status` [`PENDING_HUMAN` | `APPROVED` | `REJECTED`], `requested_plafon`, `requested_tenor`, `readiness_score`, `dsr_percent`, `monthly_installment`, `recommended_plafon`, `recommended_tenor`, `flagged_count`, `ai_narrative`, `narrative_source`, `approved_at`).
4. **`agent_audit_logs`**: Jejak langkah agen yang transparan (`proposal_id`, `step_name`, `step_status`, `source`, `latency_ms`, `payload_json`, `created_at`).

### SQL Stored Functions
1. `fn_calculate_kur_installment(plafon NUMERIC, tenor_months INT, annual_rate NUMERIC DEFAULT 6.0)`
   - Menghitung angsuran bulanan tetap dengan rumus anuitas standar KUR.
2. `fn_evaluate_kur_readiness(p_umkm_id INT, p_plafon NUMERIC, p_tenor INT)`
   - Mengagregasi `transactions` (memisahkan `INCOME`, `EXPENSE`, dan `PRIVE`), menghitung laba bersih bulanan, rasio *prive*, DSR (%), skor kesiapan `0–100` (berdasarkan konsistensi pencatatan, margin usaha, DSR, dan kebersihan dari *prive* yang belum diklarifikasi), serta rekomendasi plafon & tenor aman (target DSR ≤ 35%).

### Seed Data Demo
- 2 profil UMKM contoh dengan sektor berbeda (**Dapur Katering Ibu Sari** — 15 transaksi termasuk 4 *flagged*, dan **Toko Sembako Berkah Jaya** — 9 transaksi termasuk 2 *flagged*; total 24 transaksi) agar alur deteksi agen dan kenaikan skor pasca-reklasifikasi langsung terlihat saat demo, ditambah fitur pembuatan profil usaha baru oleh pengguna (`POST /api/umkm`).

---

## 4. Alur Agen & Human-in-the-Loop (HITL)

```text
Input Teks Natural
   -> POST /api/transactions/parse (Groq / Rule Fallback)
   -> Simpan transaksi ke PostgreSQL

Trigger Audit KUR
   -> POST /api/agent/audit
   -> kurOrchestrator.js:
        1. Jalankan SQL fn_evaluate_kur_readiness() & ambil transaksi flagged/prive
        2. Minta narasi analisis ke Groq (dengan timeout + ruleFallback)
        3. Simpan proposal ke kur_audit_proposals dengan status = PENDING_HUMAN
        4. Catat seluruh langkah ke agent_audit_logs
        5. BERHENTI (tidak boleh auto-approve)

Intervensi Pemilik Usaha (Human-in-the-Loop)
   -> Reklasifikasi transaksi meragukan (PATCH /api/transactions/:id)
   -> Opsional ubah target plafon/tenor
   -> Klik "Setujui Dossier KUR" -> POST /api/agent/approve/:id
   -> SQL menghitung ulang skor & DSR terbaru -> Status berubah ke APPROVED
   -> Ringkasan Dossier Siap-Bank otomatis terbuka
```

---

## 5. Kontrak Endpoint API Inti

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Cek status server & koneksi database PostgreSQL |
| `GET` | `/api/umkm` | Daftar seluruh profil usaha UMKM |
| `POST` | `/api/umkm` | Buat profil usaha UMKM baru |
| `GET` | `/api/umkm/:id/summary` | Profil UMKM, ringkasan kas/laba/prive, dan simulasi KUR terkini |
| `GET` | `/api/transactions` | Daftar transaksi beserta status flag & sumber parsing |
| `POST` | `/api/transactions/parse` | Parse teks natural menjadi draft transaksi (`source`: `GROQ` / `RULE_FALLBACK`) |
| `POST` | `/api/transactions` | Simpan transaksi hasil parsing ke database |
| `PATCH` | `/api/transactions/:id` | Reklasifikasi kategori/tipe transaksi oleh pemilik usaha |
| `POST` | `/api/agent/audit` | Jalankan `kurOrchestrator` -> hasilkan proposal `PENDING_HUMAN` + audit logs |
| `POST` | `/api/agent/approve/:id` | Persetujuan manusia -> re-evaluasi SQL -> status `APPROVED` -> buka dossier |

---

## 6. Desain Frontend (1 Workspace Utama)

Seluruh alur berada dalam **1 workspace utama** yang bersih dan responsif tanpa perpindahan halaman berlebihan, dilengkapi **Profile Context & Switcher Bar** (penanda `Profil Contoh Aktif` / `Profil Usaha Anda`, dropdown pemilih profil, serta modal `+ Profil Usaha Baru`):

1. **Panel Pembukuan Cepat**
   - Input teks natural + contoh cepat sekali klik yang adaptif per sektor usaha (`"Jual katering 1.2jt"`, `"Jual paket sembako harian 1.5jt"`, `"Ambil 200rb buat pulsa pribadi"`).
   - Preview hasil parsing secara langsung + indikator badge sumber (`GROQ` vs `RULE_FALLBACK`).
   - Tabel riwayat transaksi dengan penanda transaksi *prive*/anomali.
2. **Panel Agent Pipeline & Human-in-the-Loop**
   - Visualisasi langkah eksekusi agen (dari `agent_audit_logs`).
   - Daftar transaksi meragukan yang ditandai agen beserta alasan.
   - Aksi pemilik usaha: **Reklasifikasi**, **Ubah Plafon/Tenor**, dan **Setujui Dossier KUR**.
3. **Panel Simulasi & Skor KUR**
   - Gauge/indikator Skor Kesiapan KUR (`0–100`), DSR (`%`), estimasi angsuran bulanan, serta rekomendasi plafon & tenor.
   - **Dossier Siap-Bank** (ringkasan keuangan, rasio, dan narasi evaluasi) yang terkunci saat `PENDING_HUMAN` dan otomatis terbuka ketika status `APPROVED`.

---

## 7. Milestone & Deliverable PADECO 2026

Seluruh pengerjaan kode dilaksanakan pada masa lomba **17–23 Desember 2026**:

- **17 Des 2026:** Inisialisasi kode repo bersih, scaffolding `client/` & `server/`, `schema.sql` + SQL Stored Functions + seed data, `groqClient.js` + `ruleFallback.js` + `kurOrchestrator.js`, integrasi 1 Workspace Utama, serta penyempurnaan multi-profil UMKM.
- **18–21 Des 2026:** Uji menyeluruh mode `RULE_FALLBACK` & `GROQ`, verifikasi end-to-end HITL (`PENDING_HUMAN -> APPROVED`) pada desktop & mobile, serta finalisasi tampilan dan performa.
- **22–23 Des 2026:** Migrasi DB ke PostgreSQL cloud (Neon), deploy backend (Render/Railway) & frontend (Vercel), melengkapi tautan di `README.md`, dan merekam **Video Demo (3–5 menit)**.

### 4 Berkas Pengumpulan Wajib PADECO 2026
1. **Repository GitHub Publik** (`https://github.com/ererew/siagakur`)
2. **Link Live Deployment** (Vercel + Render/Railway + Neon)
3. **README Cara Pakai** (`README.md`)
4. **Video Demo (3–5 Menit)**
