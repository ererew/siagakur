# SiagaKur: Ekosistem Pembukuan Cepat, Audit HITL & Kesiapan KUR UMKM

Aplikasi web pembukuan bahasa alami, evaluasi kelayakan **Kredit Usaha Rakyat (KUR)** berbasis **PostgreSQL Stored Functions Deterministik + AI dengan Rule-Based Fallback + Gerbang Human-in-the-Loop (HITL)** yang menghubungkan **4 peran ekosistem KUR UMKM** secara berorientasi privasi.

> Dikembangkan untuk **PADECO 2026 Hacking Week (17-23 Desember 2026)**

---

## Identitas Tim & Tautan Proyek

| Keterangan | Detail |
| :--- | :--- |
| **Nama Proyek** | **SiagaKur** |
| **Pembuat** | **Muhammad Reyhan Fachrurozi** dan **Dzikra Zaidan** |
| **Repositori GitHub** | https://github.com/ererew/siagakur |
| **Link Live Deployment** | `[Isi tautan Vercel produksi setelah deployment selesai]` |
| **Video Demo (3-5 Menit)** | `[Isi tautan YouTube / Google Drive setelah perekaman selesai]` |

---

## Cara Pakai Cepat & 8 Akun Demo (4 Peran)

Buka aplikasi melalui **Link Live Deployment** atau lokal (`http://localhost:5173`), lalu masuk ke halaman **`/masuk`**. Anda dapat menekan tombol **Masuk Cepat (1 Klik)** pada panel akun demo atau login manual menggunakan kata sandi **`siagakur123`** untuk semua akun di bawah ini:

| Peran | Email | Usaha / Instansi | Fokus Skenario Pengujian |
| :--- | :--- | :--- | :--- |
| **Pemilik UMKM** | `sari.katering@siagakur.id` | **Dapur Katering Ibu Sari** (Coblong) | **Demo Utama HITL:** 15 transaksi, 4 item *prive*/anomali menunggu verifikasi (`78/100`, DSR `25,77%`) |
| **Pemilik UMKM** | `rahmat.sembako@siagakur.id` | **Toko Sembako Berkah Jaya** (Buahbatu) | Sudah menyalakan **Bank Consent**, Dossier `APPROVED`, dan berstatus **`DISETUJUI_BANK`** |
| **Pemilik UMKM** | `rina.batik@siagakur.id` | **Galeri Tenun & Batik Priangan** (Lengkong) | Omzet tahun berjalan `Rp 542.000.000` (> ambang bebas `Rp 500 juta`) untuk uji **PPh Final 0,5%** + antrean review Bank |
| **Pemilik UMKM** | `reza.kopi@siagakur.id` | **Kedai Kopi & Kudapan Braga** (Cicendo) | Transaksi harian aktif dengan 3 pengeluaran *prive* yang perlu pendampingan (`58/100`) |
| **Pemilik UMKM** | `usaha.baru@siagakur.id` | **Warung Harian Mekar Baru** (Sukajadi) | Akun baru terdaftar dengan 2 transaksi awal (uji tampilan *Belum Siap* & prioritas pendampingan Tinggi) |
| **Pembina UMKM** | `pembina@siagakur.id` | **Dinas Koperasi & Usaha Kecil** | `/pembina` (persebaran kelayakan per kecamatan), `/pembina/prioritas`, dan `/pembina/aktivitas` |
| **Mitra Bank KUR** | `analis.bank@siagakur.id` | **Unit Analis KUR Mitra Perbankan** | `/bank` (hanya melihat UMKM yang menyalakan **Bank Consent** dan menetapkan keputusan review KUR) |
| **Super Admin** | `admin@siagakur.id` | **Administrator Sistem SiagaKur** | Akses penuh lintas portal + `/admin/pengguna` (ubah peran akun) + `/admin/sistem` (ukuran DB, telemetri AI, error log) |

---

## 1. Masalah UMKM & Solusi SiagaKur

1. **Pencampuran uang usaha dengan keperluan pribadi (*prive*):** Pengeluaran rumah tangga atau transfer tanpa keterangan jelas mengaburkan laba bersih usaha saat dinilai analis kredit.
2. **Risiko halusinasi angka pada LLM:** Membiarkan model bahasa menghitung cicilan, DSR, skor kredit, atau pajak rawan salah hitung. SiagaKur mengeksekusi 100% perhitungan di PostgreSQL Stored Functions.
3. **Ketiadaan kendali privasi saat berbagi berkas ke bank & pembina:** Melalui gerbang **HITL (`PENDING_HUMAN -> APPROVED`)** dan saklar **Bank Consent**, pemilik UMKM hanya membagikan ringkasan Dossier KUR yang telah disetujui tanpa pernah mengekspos riwayat transaksi mentah.

---

## 2. Arsitektur Sistem & Batas Tanggung Jawab

```text
+-------------------------------------------------------------------------+
|        Frontend Clearday Multi-Portal (React 19 + Vite + Tailwind v4)   |
|  Beranda (/) | Masuk & 8 Akun Demo (/masuk) | Workspace UMKM (/workspace)|
|  Portal Pembina (/pembina*) | Mitra Bank (/bank) | Super Admin (/admin*)|
+------------------------------------+------------------------------------+
                                     | REST API + Bearer JWT (/api/*)
                                     v
+-------------------------------------------------------------------------+
|                  Backend Express Modular + RBAC (server/)               |
|  routes/ -> services/ -> agent/kurOrchestrator.js -> lib/{db,security}  |
+------------------+-------------------------------------+----------------+
                   |                                     |
                   v                                     v
+-------------------------------------+  +--------------------------------+
| PostgreSQL Stored Functions         |  | Groq API (5000ms AbortTimeout) |
| - fn_calculate_kur_installment      |  | + Rule-Based Fallback          |
| - fn_evaluate_kur_readiness         |  |   (ruleFallback.js)            |
| - fn_pembina_aggregate_stats        |  | (Hanya Parse Teks & Narasi +   |
| (100% Angka, Skor, DSR & PPh Final) |  |  Telemetri ai_invocation_logs) |
+-------------------------------------+  +--------------------------------+
```

### Pemisahan Tugas AI vs PostgreSQL (Zero Financial Hallucination)

| Komponen | Tanggung Jawab | Aturan Ketat |
| :--- | :--- | :--- |
| **PostgreSQL Stored Functions** (`server/db/schema.sql`) | Menghitung omzet, beban operasional, *prive*, laba bersih bulanan, angsuran anuitas KUR (6%/tahun), DSR (%), Skor Kesiapan (`0-100`) beserta 4 sub-skor, rekomendasi plafon/tenor aman (DSR <= 35%), estimasi PPh Final UMKM 0,5% (PP 55/2022, ambang bebas Rp 500 juta/tahun WP Orang Pribadi), dan agregat kecamatan Pembina. | **100% kalkulasi finansial & pajak** berjalan deterministik di SQL. |
| **Groq API** (`server/src/agent/groqClient.js`) | 1. Parsing kalimat transaksi natural menjadi JSON.<br>2. Menyusun narasi evaluasi ringkas dari angka hasil SQL. | **Dilarang menghitung angka/skor.** Wajib memakai `AbortController` (`GROQ_TIMEOUT_MS=5000`). |
| **Rule-Based Fallback** (`server/src/agent/ruleFallback.js`) | Mengambil alih otomatis bila `GROQ_API_KEY` kosong, timeout, HTTP error, atau JSON tidak valid. | Selalu menyertakan `source: "GROQ"` atau `"RULE_FALLBACK"` dan tercatat di `ai_invocation_logs`. |

---

## 3. Alur Human-in-the-Loop (HITL) & Bank Consent

1. **Input Kas & Deteksi Prive:** Pengguna mencatat transaksi bahasa alami (`POST /api/transactions/parse` -> `POST /api/transactions`). Indikasi *prive* atau transfer ambigu otomatis ditandai `is_flagged = TRUE`.
2. **Audit Agen Berhenti di `PENDING_HUMAN`:** Tombol **Jalankan Audit KUR** (`POST /api/agent/audit`) mengeksekusi `fn_evaluate_kur_readiness()`, memeriksa anomali, menyusun narasi, mencatat ke `agent_audit_logs`, dan **wajib berhenti di `PENDING_HUMAN`** (tanpa *auto-approve*).
3. **Verifikasi & Persetujuan Pemilik (`APPROVED`):** Pemilik meninjau/mereklasifikasi transaksi meragukan (`PATCH /api/transactions/:id`), lalu menekan **Setujui Dossier KUR** (`POST /api/agent/approve/:id`) yang memicu kalkulasi ulang SQL dan membuka **Dossier KUR Siap-Bank**.
4. **Bank Consent & Verifikasi Analis Bank:** Saat pemilik menyalakan saklar **Bank Consent** (`PATCH /api/umkm/:id/settings`), barulah profil kelayakan & Dossier muncul di **Portal Mitra Bank** (`GET /api/bank/submissions`) untuk diberi keputusan verifikasi (`PATCH /api/bank/submissions/:umkmId/review`).

---

## 4. Tech Stack & Struktur Folder Modular

- **Frontend (`client/`):** React 19, Vite 6, Tailwind CSS v4, GSAP, Motion, Rough Notation
- **Backend (`server/`):** Node.js 20+ (ESM, built-in `node:crypto` `scrypt` + HMAC-SHA256 JWT), Express 4, `pg`, `dotenv`, `cors`
- **Database:** PostgreSQL 18 (lokal `siagakur_db`) / Neon PostgreSQL (produksi)
- **AI & Fallback:** Groq Chat Completions API (`llama-3.3-70b-versatile`) + `ruleFallback.js`

```text
.
├── PRD.md                           # Blueprint produk & kontrak arsitektur 4 peran
├── AGENTS.md                        # Aturan modularitas, anti-hallucination, fallback & HITL
├── .env.example                     # Template environment variable backend/root
├── server/
│   ├── package.json
│   ├── db/
│   │   ├── schema.sql               # 9 tabel + Stored Functions deterministik KUR, Pajak & Agregat
│   │   ├── seed.sql                 # 8 akun (4 peran), 5 profil UMKM, 48 transaksi, proposal & review bank
│   │   └── setup.js                 # Script setup & reset database (--reset)
│   ├── scripts/
│   │   └── testAiModes.js           # Uji otomatis RULE_FALLBACK (kosong & timeout) + GROQ live
│   └── src/
│       ├── index.js                 # Entry point HTTP server
│       ├── app.js                   # Express app, CORS multi-origin, optional/RBAC auth, routes
│       ├── lib/                     # env.js, db.js, security.js (scrypt + JWT), authMiddleware.js, errorHandler.js
│       ├── agent/                   # groqClient.js, ruleFallback.js, kurOrchestrator.js
│       ├── services/                # authService, umkmService, transactionService, agentService,
│       │                            # pembinaService, bankService, adminService, telemetryService
│       └── routes/                  # health, public, auth, umkm, transaction, agent, pembina, bank, admin
└── client/
    ├── package.json
    ├── vercel.json                  # Rewrite SPA untuk deployment produksi Vercel
    ├── vite.config.js               # Proxy /api -> http://localhost:5000 saat dev lokal
    ├── .env.example                 # Template VITE_API_BASE_URL untuk Vercel
    └── src/
        ├── App.jsx                  # Shell aplikasi multi-peran & toast status global
        ├── api/client.js            # Layer pemanggilan REST API + Bearer token
        ├── context/AuthContext.jsx  # State sesi autentikasi & pemetaan home peran
        ├── lib/router.js            # History API router ringan
        ├── utils/formatters.js      # Format Rupiah, persen, waktu relatif & metadata status
        ├── components/              # AppTopBar, QuickBookkeepingPanel, AgentHitlPanel,
        │                            # KurSimulationPanel, BankDossierCard, WorkspaceSkeleton
        └── pages/                   # LandingPage, AuthPage, UmkmWorkspacePage,
                                     # PembinaPortalPage, BankPortalPage, AdminPortalPage
```

### Ringkasan Endpoint API

| Method | Endpoint | Hak Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Status server, koneksi PostgreSQL, dan status konfigurasi Groq |
| `GET` | `/api/public/stats` | Publik | Metrik agregat ekosistem dari `fn_pembina_aggregate_stats()` |
| `POST` | `/api/auth/login` | Publik | Autentikasi email/password -> token JWT & profil terhubung |
| `POST` | `/api/auth/register` | Publik | Registrasi akun `UMKM_OWNER` beserta profil usaha awal |
| `GET` | `/api/auth/me` | Login | Memuat sesi pengguna aktif |
| `GET` | `/api/auth/demo-accounts` | Publik | Daftar 8 akun demo 4 peran untuk pengujian cepat |
| `GET` | `/api/umkm` | UMKM / Admin / Demo | Daftar profil usaha (terisolasi otomatis per `UMKM_OWNER`) |
| `POST` | `/api/umkm` | UMKM / Admin / Demo | Tambah unit usaha UMKM baru |
| `GET` | `/api/umkm/:id/summary` | UMKM / Admin / Demo | Evaluasi SQL, tren kas, pajak PP 55/2022, rekomendasi aksi & dossier |
| `PATCH` | `/api/umkm/:id/settings` | UMKM / Admin | Simpan profil, legalitas (`NIB`, `P-IRT`, `Halal`), & `bank_consent` |
| `GET` / `POST` / `PATCH` | `/api/transactions*` | UMKM / Admin / Demo | Parse teks natural (`/parse`), simpan, dan reklasifikasi transaksi |
| `POST` / `GET` | `/api/agent/*` | UMKM / Admin / Demo | Audit `PENDING_HUMAN` (`/audit`), daftar proposal, & persetujuan (`/approve/:id`) |
| `GET` | `/api/pembina/aggregate` | Pembina / Bank / Admin | Persebaran skor kelayakan per kecamatan & tren UMKM aktif |
| `GET` | `/api/pembina/priorities` | Pembina / Admin | Prioritas pendampingan UMKM binaan dengan filter kecamatan & status |
| `GET` | `/api/pembina/activities` | Pembina / Admin | Monitoring aktivitas pengguna lintas peran |
| `GET` | `/api/bank/submissions` | Bank / Admin | Antrean UMKM yang menyalakan `bank_consent = TRUE` |
| `PATCH` | `/api/bank/submissions/:umkmId/review` | Bank / Admin | Simpan keputusan verifikasi analis KUR perbankan |
| `GET` / `PATCH` | `/api/admin/users*` | Super Admin | Daftar seluruh akun & ubah peran akun non-super-admin |
| `GET` | `/api/admin/system` | Super Admin | Ukuran database PostgreSQL, telemetri GROQ vs Fallback 7 hari & error log |

---

## 5. Panduan Menjalankan Secara Lokal & Seed Reset

### Prasyarat
- **Node.js** v20+ & **npm**
- **PostgreSQL** (diuji dengan PostgreSQL 18 di `localhost:5432`)

### Langkah Setup Lokal

1. **Clone repositori & masuk ke folder proyek:**
   ```bash
   git clone https://github.com/ererew/siagakur.git
   cd siagakur
   ```
2. **Buat database PostgreSQL lokal:**
   ```sql
   CREATE DATABASE siagakur_db;
   ```
3. **Salin `.env.example` menjadi `.env` di root proyek:**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL` dengan password PostgreSQL lokal Anda (`GROQ_API_KEY` boleh dibiarkan kosong untuk mode `RULE_FALLBACK`):
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_ORIGIN=http://localhost:5173
   DATABASE_URL=postgresql://postgres:PASSWORD_ANDA@localhost:5432/siagakur_db
   JWT_SECRET=ganti_dengan_secret_acak_minimal_32_karakter
   GROQ_API_KEY=
   GROQ_MODEL=llama-3.3-70b-versatile
   GROQ_TIMEOUT_MS=5000
   ```
4. **Instal dependensi backend dan frontend:**
   ```bash
   npm install --prefix server
   npm install --prefix client
   ```
5. **Pasang skema, Stored Functions, dan seed 8 akun demo:**
   ```bash
   npm run db:setup --prefix server
   ```
   Untuk me-reset seluruh tabel kembali ke kondisi awal yang bersih (`8 akun`, `5 profil UMKM`, `48 transaksi`, `2 proposal`, `2 review bank`) sebelum presentasi atau rekam video:
   ```bash
   npm run db:reset --prefix server
   ```
6. **Jalankan backend & frontend (2 terminal):**
   ```bash
   # Terminal 1 (Backend di http://localhost:5000)
   npm run dev --prefix server

   # Terminal 2 (Frontend di http://localhost:5173)
   npm run dev --prefix client
   ```

---

## 6. Pengujian Mode `RULE_FALLBACK` vs `GROQ`

Jalankan skrip verifikasi otomatis:
```bash
npm run test:ai --prefix server
```
- **Scenario A:** Memastikan saat `GROQ_API_KEY` kosong, parsing & narasi berjalan lewat `RULE_FALLBACK`.
- **Scenario B:** Memastikan saat `GROQ_TIMEOUT_MS=1`, `AbortController` membatalkan panggilan tepat waktu dan pulih otomatis lewat `ruleFallback.js`.
- **Scenario C:** Otomatis menguji `GROQ` live ketika `GROQ_API_KEY` diisi pada `.env`.

---

## 7. Panduan Deployment Produksi (Neon + Render/Railway + Vercel)

1. **Database Neon PostgreSQL:** Buat proyek di [Neon](https://neon.tech/), salin `DATABASE_URL` (`?sslmode=require`), lalu jalankan `npm run db:setup --prefix server` dengan `DATABASE_URL` Neon tersebut.
2. **Backend Render / Railway (`Root Directory: server`):**
   - Build Command: `npm install` | Start Command: `npm start`
   - Environment Variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN=https://<domain-vercel-anda>,http://localhost:5173`, `GROQ_API_KEY` (opsional), `GROQ_MODEL=llama-3.3-70b-versatile`, `GROQ_TIMEOUT_MS=5000`.
3. **Frontend Vercel (`Root Directory: client`):**
   - Framework Preset: `Vite` | Build Command: `npm run build` | Output Directory: `dist` (routing SPA sudah ditangani otomatis oleh `client/vercel.json`).
   - Environment Variable: `VITE_API_BASE_URL=https://<domain-backend-anda>/api`.

---

## 8. Panduan Alur Video Demo (3-5 Menit)

1. **Beranda & Cara Kerja (0:00-0:40):** Tunjukkan metrik PostgreSQL langsung di `/`, uji kotak parser transaksi langsung, lalu klik **Masuk & Uji 8 Akun Demo** (`/masuk`).
2. **Peran 1 - Pemilik UMKM & HITL (0:40-2:15):** Masuk 1-klik sebagai **Dapur Katering Ibu Sari**, catat transaksi baru, jalankan **Audit KUR** (`PENDING_HUMAN` + `agent_audit_logs`), verifikasi transaksi *prive*, klik **Setujui Dossier KUR** (`APPROVED`), tunjukkan tab **Laporan Laba Rugi & Pajak PP 55/2022**, lalu nyalakan **Bank Consent** di tab **Profil & Izin Bank**.
3. **Peran 2 - Analis Mitra Bank (2:15-3:05):** Ganti akun ke `analis.bank@siagakur.id` (`/bank`), perlihatkan berkas Ibu Sari kini muncul di antrean karena Bank Consent aktif (tanpa transaksi mentah), lalu simpan keputusan **Disetujui Bank**.
4. **Peran 3 & 4 - Pembina UMKM & Super Admin (3:05-4:15):** Ganti ke `pembina@siagakur.id` (`/pembina` & `/pembina/prioritas`) untuk melihat peta kelayakan kecamatan dan prioritas binaan, lalu tutup di `admin@siagakur.id` (`/admin/pengguna` & `/admin/sistem`) memperlihatkan pengaturan RBAC dan telemetri nyata PostgreSQL + AI Fallback.
