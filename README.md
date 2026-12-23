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
| **Link Live Deployment (Frontend)** | https://siagakur.vercel.app |
| **Backend API Live (Health)** | https://siagakur-api.vercel.app/api/health |
| **Database Produksi** | Neon PostgreSQL (`summer-heart-72607811`, `aws-ap-southeast-1`) |
| **Video Demo (3-5 Menit)** | `[Isi tautan YouTube / Google Drive setelah perekaman selesai]` |

---

## Cara Pakai Cepat & Akun Demo Juri (4 Peran)

Buka aplikasi melalui **Link Live Deployment** (`https://siagakur.vercel.app`) atau lokal (`http://localhost:5173`), lalu masuk ke halaman **`/masuk`**.

- **Masuk Mode Cepat UMKM (1 Klik):** Panel **Masuk Mode Cepat UMKM** di `/masuk` **hanya menampilkan 5 akun Pemilik UMKM** (tanpa memajang kata sandi di layar UI) agar tampilan publik tetap berfokus pada alur pemilik usaha.
- **Login Mitra & Pengelola (Manual):** Untuk menguji portal **Pembina UMKM**, **Mitra Bank KUR**, dan **Super Admin**, silakan masuk secara manual melalui form **Email & Kata Sandi** di `/masuk` menggunakan email pada tabel di bawah dan kata sandi **`siagakur123`** (berlaku untuk seluruh 8 akun pengujian berikut):

| Peran | Email | Usaha / Instansi | Fokus Skenario Pengujian |
| :--- | :--- | :--- | :--- |
| **Pemilik UMKM** | `sari.katering@siagakur.id` | **Dapur Katering Ibu Sari** (Coblong) | **Demo Utama HITL:** 15 transaksi, 4 item pengeluaran pribadi (*prive*)/anomali menunggu verifikasi (`78/100`, rasio cicilan/DSR `25,77%`) |
| **Pemilik UMKM** | `rahmat.sembako@siagakur.id` | **Toko Sembako Berkah Jaya** (Buahbatu) | Sudah menyalakan **Izin Berbagi Berkas ke Bank (Bank Consent)**, Dossier `APPROVED`, dan berstatus **`DISETUJUI_BANK`** |
| **Pemilik UMKM** | `rina.batik@siagakur.id` | **Galeri Tenun & Batik Priangan** (Lengkong) | Omzet tahun berjalan `Rp 542.000.000` (> ambang bebas `Rp 500 juta`) untuk uji **PPh Final 0,5%** + antrean review Bank |
| **Pemilik UMKM** | `reza.kopi@siagakur.id` | **Kedai Kopi & Kudapan Braga** (Cicendo) | Transaksi harian aktif dengan 3 Pengeluaran Pribadi (Prive) yang perlu pendampingan (`58/100`) |
| **Pemilik UMKM** | `usaha.baru@siagakur.id` | **Warung Harian Mekar Baru** (Sukajadi) | Akun baru terdaftar dengan 2 transaksi awal (uji tampilan *Belum Siap* & prioritas pendampingan Tinggi) |
| **Pembina UMKM** | `pembina@siagakur.id` | **Dinas Koperasi & Usaha Kecil** | `/pembina` (persebaran kelayakan per kecamatan), `/pembina/prioritas`, dan `/pembina/aktivitas` |
| **Mitra Bank KUR** | `analis.bank@siagakur.id` | **Unit Analis KUR Mitra Perbankan** | `/bank` (hanya melihat UMKM yang menyalakan **Izin Berbagi Berkas ke Bank (Bank Consent)** dan menetapkan keputusan review KUR) |
| **Super Admin** | `admin@siagakur.id` | **Administrator Sistem SiagaKur** | Akses penuh lintas portal + `/admin/pengguna` (ubah peran akun) + `/admin/sistem` (ukuran DB, telemetri AI, error log) |

---

## 1. Masalah UMKM & Solusi SiagaKur

1. **Pencampuran uang usaha dengan Pengeluaran Pribadi (Prive):** Pengeluaran rumah tangga atau transfer tanpa keterangan jelas mengaburkan laba bersih usaha saat dinilai analis kredit.
2. **Risiko halusinasi angka pada LLM:** Membiarkan model bahasa menghitung cicilan, rasio cicilan (DSR), skor kredit, atau pajak rawan salah hitung. SiagaKur mengeksekusi 100% perhitungan di PostgreSQL Stored Functions.
3. **Ketiadaan kendali privasi saat berbagi berkas ke bank & pembina:** Melalui gerbang **HITL (`PENDING_HUMAN -> APPROVED`)** dan saklar **Izin Berbagi Berkas ke Bank (Bank Consent)**, pemilik UMKM hanya membagikan ringkasan Dossier KUR yang telah disetujui tanpa pernah mengekspos riwayat transaksi mentah.

---

## 2. Arsitektur Sistem & Batas Tanggung Jawab

```text
+--------------------------------------------------------------------------------+
| Frontend Multi-Portal: Ice Blue · Ocean · Silver (https://siagakur.vercel.app) |
| React 19 + Vite + Tailwind v4 + Liquid Glass Navbar + Cetak PDF Dossier KUR    |
| Beranda (/) | Masuk & Mode Cepat UMKM (/masuk) | Workspace (/workspace)        |
| Portal Pembina (/pembina*) | Mitra Bank (/bank) | Super Admin (/admin*)        |
+---------------------------------------+----------------------------------------+
                                        | REST API + Bearer JWT (/api/*)
                                        v
+--------------------------------------------------------------------------------+
| Backend Express Modular + RBAC (https://siagakur-api.vercel.app/api/health)    |
| routes/ -> services/ -> agent/kurOrchestrator.js -> lib/{db,security}          |
+--------------------+-------------------------------------+---------------------+
                     |                                     |
                     v                                     v
+--------------------------------------+  +--------------------------------------+
| Neon PostgreSQL (aws-ap-southeast-1) |  | Groq API (5000ms AbortTimeout)       |
| Project: summer-heart-72607811       |  | + Rule-Based Fallback                |
| - fn_calculate_kur_installment       |  |   (ruleFallback.js)                  |
| - fn_evaluate_kur_readiness          |  | (Hanya Parse Teks, Narasi &          |
| - fn_pembina_aggregate_stats         |  |  Asisten Siaga + Telemetri AI)       |
| (100% Angka, Skor, DSR & PPh Final)  |  |                                      |
+--------------------------------------+  +--------------------------------------+
```

### Sistem Desain Visual & Kualitas Aksesibilitas

- **Palet 60/30/10:** Dominan **Ice Blue (`#EEF4FB`)** sebagai kanvas bersih, **Ocean (`#1E3E72`)** sebagai warna otoritas perbankan/aksi utama, dan **Silver (`#C8D4E3`)** sebagai aksen bingkai & permukaan netral, dilengkapi **Liquid Glass Navbar** yang responsif.
- **Tipografi Editorial:** **The Seasons / Cormorant Garamond** untuk judul editorial, **Plus Jakarta Sans** untuk antarmuka utama, dan **JetBrains Mono** untuk angka finansial tabular (`tabular-nums`).
- **Standar Kualitas Live (Lighthouse):** **Accessibility 100**, **SEO 100**, kontras WCAG AA, dan **0 console error** pada seluruh jalur utama produksi.

### Pemisahan Tugas AI vs PostgreSQL (Zero Financial Hallucination)

| Komponen | Tanggung Jawab | Aturan Ketat |
| :--- | :--- | :--- |
| **PostgreSQL Stored Functions** (`server/db/schema.sql`) | Menghitung omzet, beban operasional, *prive*, laba bersih bulanan, angsuran anuitas KUR (6%/tahun), DSR (%), Skor Kesiapan (`0-100`) beserta 4 sub-skor, rekomendasi plafon/tenor aman (DSR <= 35%), estimasi PPh Final UMKM 0,5% (PP 55/2022, ambang bebas Rp 500 juta/tahun WP Orang Pribadi), dan agregat kecamatan Pembina. | **100% kalkulasi finansial & pajak** berjalan deterministik di SQL. |
| **Groq API** (`server/src/agent/groqClient.js`) | 1. Parsing kalimat transaksi natural menjadi JSON.<br>2. Menyusun narasi evaluasi ringkas dari angka hasil SQL. | **Dilarang menghitung angka/skor.** Wajib memakai `AbortController` (`GROQ_TIMEOUT_MS=5000`). |
| **Rule-Based Fallback** (`server/src/agent/ruleFallback.js`) | Mengambil alih otomatis bila `GROQ_API_KEY` kosong, timeout, HTTP error, atau JSON tidak valid. | Selalu menyertakan `source: "GROQ"` atau `"RULE_FALLBACK"` dan tercatat di `ai_invocation_logs`. |

---

## 3. Alur Human-in-the-Loop (HITL) & Izin Berbagi Berkas ke Bank (Bank Consent)

1. **Input Kas & Deteksi Pengeluaran Pribadi (Prive):** Pengguna mencatat transaksi bahasa alami (`POST /api/transactions/parse` -> `POST /api/transactions`). Indikasi Pengeluaran Pribadi (Prive) atau transfer ambigu otomatis ditandai `is_flagged = TRUE`.
2. **Audit Agen Berhenti di `PENDING_HUMAN`:** Tombol **Jalankan Audit KUR** (`POST /api/agent/audit`) mengeksekusi `fn_evaluate_kur_readiness()`, memeriksa anomali, menyusun narasi, mencatat ke `agent_audit_logs`, dan **wajib berhenti di `PENDING_HUMAN`** (tanpa *auto-approve*).
3. **Verifikasi & Persetujuan Pemilik (`APPROVED`):** Pemilik meninjau/mereklasifikasi transaksi meragukan (`PATCH /api/transactions/:id`), lalu menekan **Setujui Dossier KUR** (`POST /api/agent/approve/:id`) yang memicu kalkulasi ulang SQL dan membuka **Dossier KUR Siap-Bank**.
4. **Cetak PDF Paket Dokumen Pengajuan KUR (A4 Multi-Halaman):** Setelah Dossier terbuka, pemilik usaha dapat mencetak atau menyimpan **Paket Dokumen Pengajuan KUR** (`client/src/components/BankDossierCard.jsx`) yang mencakup:
   - **ID Ringkasan unik** berformat `SK-KUR-YYYY-XXXX` beserta stempel tanggal cetak.
   - Pemisahan tegas antara **Status Verifikasi Dokumen** (*Disetujui Pemilik Usaha* beserta waktu persetujuan) dan **Status Kelayakan Kapasitas** (*Layak / Perlu Evaluasi Ulang / Belum Memenuhi Ambang DSR*).
   - Ringkasan profil, legalitas (`NIB`, `P-IRT`, `Halal`), arus kas terpisah dari *prive*, simulasi angsuran/DSR, serta **Lampiran Tabel Rincian Transaksi Tercatat** multi-halaman dengan header tabel berulang (`thead`).
   - Blok persetujuan pemilik dan **Catatan Keterbukaan / Disclaimer** eksplisit bahwa dokumen adalah evaluasi mandiri SiagaKur, bukan keputusan kredit resmi bank penyalur KUR maupun pengesahan/sertifikasi resmi OJK.
5. **Izin Berbagi Berkas ke Bank (Bank Consent) & Verifikasi Analis Bank:** Saat pemilik menyalakan saklar **Izin Berbagi Berkas ke Bank (Bank Consent)** (`PATCH /api/umkm/:id/settings`), barulah profil kelayakan & Dossier muncul di **Portal Mitra Bank** (`GET /api/bank/submissions`) untuk diberi keputusan verifikasi (`PATCH /api/bank/submissions/:umkmId/review`).

---

## 4. Tech Stack & Struktur Folder Modular

- **Frontend (`client/`):** React 19, Vite 6, Tailwind CSS v4, GSAP, Motion, Rough Notation, Lottie (`lottie-web`); sistem desain **Ice Blue (`#EEF4FB`) · Ocean (`#1E3E72`) · Silver (`#C8D4E3`)** dengan tipografi **The Seasons / Cormorant Garamond + Plus Jakarta Sans + JetBrains Mono**, Liquid Glass navbar, dan skor Lighthouse (**Accessibility 100**, **SEO 100**, **0 console error**)
- **Backend (`server/`):** Node.js 20+ (ESM, built-in `node:crypto` `scrypt` + HMAC-SHA256 JWT), Express 4, `pg`, `dotenv`, `cors`
- **Database:** PostgreSQL 18 (lokal `siagakur_db`) / Neon PostgreSQL produksi (`summer-heart-72607811`, region `aws-ap-southeast-1`)
- **AI & Fallback:** Groq Chat Completions API (`llama-3.3-70b-versatile`) + `ruleFallback.js`

```text
.
├── PRD.md                           # Blueprint produk & kontrak arsitektur 4 peran
├── AGENTS.md                        # Aturan modularitas, anti-hallucination, fallback & HITL
├── .env.example                     # Template environment variable backend/root
├── server/
│   ├── package.json
│   ├── vercel.json                  # Konfigurasi serverless rewrite untuk Vercel Backend API
│   ├── api/
│   │   └── index.js                 # Entry point serverless Express untuk Vercel
│   ├── db/
│   │   ├── schema.sql               # 10 tabel (termasuk assistant_messages) + Stored Functions deterministik
│   │   ├── seed.sql                 # 8 akun (4 peran), 5 profil UMKM, 48 transaksi, proposal & review bank
│   │   └── setup.js                 # Script setup & reset database (--reset)
│   ├── scripts/
│   │   ├── smokeCheck.js            # Uji smoke check produksi/lokal (termasuk mode --readonly)
│   │   └── testAiModes.js           # Uji otomatis RULE_FALLBACK (kosong & timeout) + GROQ live
│   └── src/
│       ├── index.js                 # Entry point HTTP server lokal
│       ├── app.js                   # Express app, security headers, CORS multi-origin, RBAC, routes
│       ├── lib/                     # env.js, db.js, security.js (scrypt + JWT), authMiddleware.js, errorHandler.js
│       ├── agent/                   # groqClient.js, ruleFallback.js, kurOrchestrator.js
│       ├── services/                # authService, umkmService, transactionService, agentService,
│       │                            # assistantService, pembinaService, bankService, adminService, telemetryService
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
        │                            # KurSimulationPanel, BankDossierCard, SiagaAssistantWidget, WorkspaceSkeleton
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
| `GET` / `DELETE` / `POST` | `/api/agent/assistant/messages` & `/api/agent/assistant/ask` | UMKM / Admin | **Asisten Siaga:** muat/hapus riwayat percakapan (`assistant_messages`) & tanya kesiapan KUR berbasis angka SQL |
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

## 7. Panduan Deployment Produksi (Vercel Full-Stack + Neon PostgreSQL)

Deployment produksi aktif SiagaKur berjalan di **Vercel** untuk frontend (`client/` -> `https://siagakur.vercel.app`) dan backend Express Serverless (`server/` -> `https://siagakur-api.vercel.app/api/health`) yang terhubung ke **Neon PostgreSQL** (`summer-heart-72607811`, `aws-ap-southeast-1`). Seluruh konfigurasi produksi (`pg` SSL otomatis, security headers, `CLIENT_ORIGIN` multi-origin, `client/vercel.json`, `server/vercel.json`, `server/api/index.js`, serta opsi alternatif `render.yaml`) disiapkan tanpa menyimpan kredensial asli di repositori.

### 7.1. Migrasi Skema & Seed ke Neon PostgreSQL (PowerShell Windows)

1. Buat proyek di [Neon](https://neon.tech/) (produksi aktif: proyek `summer-heart-72607811`, region `aws-ap-southeast-1`) dan salin connection string `DATABASE_URL` (pastikan berakhiran `?sslmode=require`).
2. Dari folder root proyek di **PowerShell Windows**, jalankan migrasi 10 tabel, Stored Functions, dan seed awal ke database Neon:
   ```powershell
   $env:DATABASE_URL = "postgresql://<user>:<password>@<host>.neon.tech/<db>?sslmode=require"
   npm run db:setup --prefix server
   Remove-Item Env:DATABASE_URL
   ```
   *(Catatan: Jika ingin mengatur ulang database Neon ke kondisi seed awal yang bersih, ganti `db:setup` dengan `npm run db:reset --prefix server`. Jangan pernah menyimpan URL Neon berisi password ke dalam repositori Git.)*

### 7.2. Deploy Backend `server/` di Vercel (Produksi Aktif)

Backend `server/` berjalan sebagai Vercel Serverless Express API melalui `server/api/index.js` dan rewrite `server/vercel.json`:

- **Live URL Produksi (Health Check):** https://siagakur-api.vercel.app/api/health (Base API: `https://siagakur-api.vercel.app/api`)
- **Root Directory:** `server`
- **Framework Preset:** `Other`

Daftar Environment Variables pada dashboard **Vercel (Backend) -> Settings -> Environment Variables**:

| Variabel | Wajib | Nilai / Format yang Benar | Catatan |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Wajib | `production` | Mengaktifkan SSL PostgreSQL dan mode produksi |
| `DATABASE_URL` | Wajib | `postgresql://<user>:<pass>@<host>.neon.tech/<db>?sslmode=require` | Connection string dari Neon PostgreSQL |
| `CLIENT_ORIGIN` | Wajib | `https://siagakur.vercel.app,http://localhost:5173` | Daftar origin dipisahkan koma, **tanpa trailing slash (`/`)** agar bebas error CORS |
| `JWT_SECRET` | Wajib | String acak minimal 32 karakter | Jangan gunakan secret default pengembangan |
| `GROQ_API_KEY` | Opsional | `gsk_...` | Kosongkan jika ingin berjalan pada mode `RULE_FALLBACK` |
| `GROQ_MODEL` | Opsional | `llama-3.3-70b-versatile` | Model parser teks & narasi |
| `GROQ_TIMEOUT_MS` | Opsional | `5000` | Batas timeout `AbortController` sebelum fallback otomatis |

*(Opsi Alternatif: File [`render.yaml`](./render.yaml) tetap tersedia di root repositori untuk deployment backend di Render Web Service bila billing/instance Render digunakan.)*

### 7.3. Deploy Frontend `client/` di Vercel

1. Import repositori GitHub di [Vercel](https://vercel.com/) (produksi aktif: `https://siagakur.vercel.app`).
2. Atur konfigurasi proyek berikut:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   *(Routing SPA untuk `/workspace`, `/masuk`, `/pembina`, `/bank`, dan `/admin` sudah ditangani oleh `client/vercel.json`.)*
3. Tambahkan Environment Variable di **Vercel (Frontend) -> Settings -> Environment Variables**:

| Variabel | Wajib | Nilai / Format yang Benar | Catatan |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | Wajib | `https://siagakur-api.vercel.app/api` | Akhiri dengan `/api` tanpa trailing slash (`/`) agar bebas error 404 |

4. Setelah URL produksi Vercel aktif, pastikan URL frontend (tanpa `/`) sudah terdaftar pada `CLIENT_ORIGIN` di dashboard Backend Vercel lalu redeploy bila ada perubahan variabel.

### 7.4. Verifikasi Pasca-Deploy & Checklist Pengumpulan PADECO 2026

1. **Cek Health Endpoint Backend:** buka `https://siagakur-api.vercel.app/api/health` di browser dan pastikan respons menampilkan `"status": "ok"`, `"db": "connected"`, `db_latency_ms`, dan `ai_status` (`ready` bila `GROQ_API_KEY` aktif, atau `fallback_only` bila kosong).
2. **Jalankan Smoke Check Read-Only (tanpa menulis data ke DB produksi):**
   ```powershell
   node server/scripts/smokeCheck.js --api=https://siagakur-api.vercel.app/api --readonly
   ```
   Pastikan seluruh pengecekan (`GET /health`, `GET /public/stats`, `POST /auth/login`, `GET /umkm`, `GET /umkm/:id/summary`, dan `POST /transactions/parse`) berstatus **`PASS`**.
3. **Checklist Uji Browser di URL Vercel (`https://siagakur.vercel.app`):**
   - Buka `/`, pastikan statistik ekosistem muncul dan refresh langsung pada `/masuk` maupun `/workspace` tidak menghasilkan 404.
   - Uji login Mode Cepat UMKM, perpindahan profil/simulasi KUR, input transaksi, alur HITL (`PENDING_HUMAN -> APPROVED`), **Asisten Siaga**, dan tombol **Cetak / Simpan PDF** pada **Paket Dokumen Pengajuan KUR** (`SK-KUR-YYYY-XXXX`) dengan **0 console error**.
4. **Finalisasi Pengumpulan PADECO 2026:**
   - Perbarui baris **Video Demo (3-5 Menit)** pada tabel **Identitas Tim & Tautan Proyek** di bagian atas `README.md`, lalu push ke branch `main`.
