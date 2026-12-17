# SiagaKur — Pembukuan Cepat & Audit Kesiapan KUR UMKM

Aplikasi web pembukuan harian dan audit kesiapan **Kredit Usaha Rakyat (KUR)** berbasis **SQL Deterministik + AI dengan Rule-Based Fallback + Human-in-the-Loop (HITL)** untuk pelaku UMKM Indonesia.

> Dikembangkan untuk **PADECO 2026 Hacking Week (17–23 Desember 2026)**

---

## Identitas Tim & Tautan Proyek

| Keterangan | Detail |
| :--- | :--- |
| **Nama Proyek** | **SiagaKur** |
| **Pembuat** | **Muhammad Reyhan Fachrurozi** dan **Dzikra Zaidan** |
| **Repositori GitHub** | https://github.com/ererew/siagakur |
| **Link Live Deployment** | `[Isi tautan Vercel produksi setelah deployment selesai]` |
| **Video Demo (3–5 Menit)** | `[Isi tautan YouTube / Google Drive setelah perekaman selesai]` |

---

## Cara Pakai Aplikasi (Untuk Juri & Pengguna)

Aplikasi dapat langsung diuji melalui **Link Live Deployment** di atas atau dijalankan secara lokal (`http://localhost:5173`):

1. **Pilih atau Buat Profil UMKM:** Di panel konteks bagian atas, pilih salah satu dari dua profil contoh bawaan (**Dapur Katering Ibu Sari** — sektor kuliner, atau **Toko Sembako Berkah Jaya** — sektor ritel) melalui dropdown pemilih profil, atau klik **+ Profil Usaha Baru** untuk membuat workspace pembukuan usaha Anda sendiri.
2. **Catat Transaksi Cepat (AI + Fallback):** Masukkan transaksi harian dengan bahasa sehari-hari (atau klik contoh cepat yang menyesuaikan sektor usaha aktif), tekan **Analisis Teks**, periksa badge sumber parsing (`GROQ` atau `RULE_FALLBACK`), lalu simpan ke PostgreSQL.
3. **Simulasi Plafon & Tenor (Deterministik SQL):** Atur nominal plafon dan tenor di panel **Simulasi & Skor KUR** untuk melihat perhitungan angsuran, DSR (%), skor kesiapan `0–100`, serta tombol **Terapkan Rekomendasi** dari PostgreSQL Stored Functions.
4. **Audit Agen & Gerbang HITL (`PENDING_HUMAN` -> `APPROVED`):** Klik **Jalankan Audit KUR** agar agen mengevaluasi angka SQL dan berhenti di status `PENDING_HUMAN`. Tinjau transaksi meragukan/*prive* (reklasifikasi bila perlu), periksa jejak `agent_audit_logs`, lalu klik **Setujui Dossier KUR** untuk mengubah status menjadi `APPROVED` dan membuka **Dossier KUR Siap-Bank** (siap cetak/simpan PDF).

---

## 1. Masalah UMKM & Solusi SiagaKur

1. **Pembukuan bercampur dengan pengeluaran pribadi (*prive*):** Catatan transaksi UMKM sering tercampur dengan kebutuhan rumah tangga atau pengeluaran tanpa keterangan jelas, sehingga laba usaha terlihat lebih kecil atau tidak terpercaya di mata bank.
2. **Kesulitan mengukur kelayakan KUR sebelum ke bank:** Pelaku UMKM sering tidak mengetahui rasio cicilan terhadap laba bersih (*Debt Service Ratio* / DSR), skor kesiapan, maupun plafon dan tenor yang aman.
3. **Risiko halusinasi angka pada LLM:** Membiarkan model bahasa menghitung omzet, anuitas, atau skor kredit rawan salah hitung. SiagaKur memisahkan tugas secara tegas agar angka finansial selalu 100% deterministik.

---

## 2. Arsitektur Sistem & Batas Tanggung Jawab (Zero Financial Hallucination)

```text
+-------------------------------------------------------------------+
|                   Frontend (React + Vite + Tailwind v4)           |
|  1 Workspace Utama: Pembukuan Cepat | Agent HITL | Simulasi & KUR |
+---------------------------------+---------------------------------+
                                  | REST API (/api/*)
                                  v
+-------------------------------------------------------------------+
|                   Backend Express Modular (server/)               |
|  routes/ -> services/ -> agent/kurOrchestrator.js -> lib/db.js    |
+----------------+----------------------------------+---------------+
                 |                                  |
                 v                                  v
+---------------------------------+  +------------------------------+
| PostgreSQL Stored Functions     |  | Groq API (5000ms timeout)    |
| - fn_calculate_kur_installment  |  | + Rule-Based Fallback        |
| - fn_evaluate_kur_readiness     |  |   (ruleFallback.js)          |
| (100% Perhitungan Angka & Skor) |  | (Hanya Parse Teks & Narasi)  |
+---------------------------------+  +------------------------------+
```

### Pemisahan Tugas AI vs PostgreSQL

| Komponen | Tanggung Jawab | Aturan Ketat |
| :--- | :--- | :--- |
| **PostgreSQL Stored Functions** (`server/db/schema.sql`) | Menghitung total omzet, beban operasional, *prive*, rata-rata laba bersih bulanan, angsuran anuitas KUR (default 6%/tahun), DSR (%), Skor Kesiapan (`0–100`), dan rekomendasi plafon/tenor aman (DSR ≤ 35%). | **100% kalkulasi finansial** berjalan deterministik di SQL. |
| **Groq API** (`server/src/agent/groqClient.js`) | 1. Parsing teks natural transaksi (mis. `"Jual katering 1.2jt"`) menjadi JSON terstruktur.<br>2. Menyusun narasi evaluasi ringkas dari angka hasil SQL. | **Dilarang menghitung angka/skor.** Wajib memakai `AbortController` (`GROQ_TIMEOUT_MS=5000`). |
| **Rule-Based Fallback** (`server/src/agent/ruleFallback.js`) | Mengambil alih otomatis bila `GROQ_API_KEY` kosong, timeout, HTTP error, atau JSON tidak valid. | Selalu mengembalikan metadata sumber eksplisit: `source: "GROQ"` atau `"RULE_FALLBACK"`. |

---

## 3. Alur Human-in-the-Loop (HITL) & Auditability

1. **Input & Deteksi Prive/Anomali:** Pengguna mengetik transaksi harian di panel **Pembukuan Cepat** (`POST /api/transactions/parse` -> `POST /api/transactions`). Transaksi pribadi (*prive*) atau transfer tanpa keterangan ditandai `is_flagged = TRUE`.
2. **Audit Agen Berhenti di Gerbang Manusia (`PENDING_HUMAN`):** Saat pengguna menekan **Jalankan Audit KUR** (`POST /api/agent/audit`), `kurOrchestrator.js`:
   - Mengeksekusi `fn_evaluate_kur_readiness()` di PostgreSQL (`SQL_EVALUATION`).
   - Mengumpulkan transaksi *flagged* yang belum ditinjau (`ANOMALY_CHECK`).
   - Menyusun narasi awal melalui Groq atau Rule Fallback (`NARRATIVE_GENERATION`).
   - Menyimpan proposal dengan status **wajib `PENDING_HUMAN`** (`AWAITING_HUMAN_APPROVAL`). **Agen dilarang melakukan *auto-approve*.**
   - Mencatat setiap langkah ke tabel `agent_audit_logs`.
3. **Verifikasi & Reklasifikasi Pemilik Usaha:** Pemilik meninjau transaksi meragukan, mengubah tipe/kategori bila perlu (`PATCH /api/transactions/:id`), dan menyimulasikan plafon/tenor.
4. **Persetujuan Eksplisit & Terbitnya Dossier (`APPROVED`):** Pemilik menekan **Setujui Dossier KUR** (`POST /api/agent/approve/:id`), memicu kalkulasi ulang deterministik di SQL (`SQL_RECALCULATION`), narasi final (`FINAL_NARRATIVE_GENERATION`), pencatatan `HUMAN_APPROVED`, perubahan status ke `APPROVED`, serta pembukaan **Dossier KUR Siap-Bank** (yang terkunci sebelum persetujuan).

---

## 4. Tech Stack & Struktur Folder Modular

- **Frontend (`client/`):** React 19, Vite 6, Tailwind CSS v4, GSAP, Motion, Rough Notation
- **Backend (`server/`):** Node.js (ESM), Express 4, `pg`, `dotenv`, `cors`
- **Database:** PostgreSQL 18 (lokal `siagakur_db`) / Neon PostgreSQL (produksi)
- **AI & Fallback:** Groq Chat Completions API (`llama-3.3-70b-versatile`) + `ruleFallback.js`

```text
.
├── PRD.md                           # Blueprint produk & kontrak arsitektur
├── AGENTS.md                        # Aturan kerja agen (modular, anti-hallucination, HITL)
├── .env.example                     # Template environment variable backend/root
├── server/
│   ├── package.json
│   ├── db/
│   │   ├── schema.sql               # 4 tabel inti + fn_calculate_kur_installment & fn_evaluate_kur_readiness
│   │   ├── seed.sql                 # 2 profil UMKM contoh (Dapur Katering Ibu Sari & Toko Sembako Berkah Jaya, 24 transaksi + 6 flagged)
│   │   └── setup.js                 # Script setup & reset database (--reset)
│   ├── scripts/
│   │   └── testAiModes.js           # Uji otomatis RULE_FALLBACK (kosong & timeout) + GROQ live
│   └── src/
│       ├── index.js                 # Entry point HTTP server
│       ├── app.js                   # Express app, CORS multi-origin, routing, error handler
│       ├── lib/                     # env.js, db.js (pg Pool & transaksi), errorHandler.js
│       ├── agent/                   # groqClient.js, ruleFallback.js, kurOrchestrator.js
│       ├── services/                # umkmService.js, transactionService.js, agentService.js
│       └── routes/                  # healthRoutes, umkmRoutes, transactionRoutes, agentRoutes
└── client/
    ├── package.json
    ├── vite.config.js               # Proxy /api -> http://localhost:5000 saat dev lokal
    ├── .env.example                 # Template VITE_API_BASE_URL untuk Vercel
    └── src/
        ├── App.jsx                  # Orkestrasi state 1 Workspace Utama & multi-profil UMKM
        ├── api/client.js            # Layer pemanggilan REST API
        ├── utils/formatters.js      # Format Rupiah, persen, tanggal, pemetaan status
        └── components/              # WorkspaceHeader, WorkspaceSkeleton, QuickBookkeepingPanel,
                                     # AgentHitlPanel, KurSimulationPanel, BankDossierCard
```

### Ringkasan Endpoint API

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status server, koneksi PostgreSQL, dan status konfigurasi Groq |
| `GET` | `/api/umkm` | Daftar seluruh profil usaha UMKM yang tersimpan |
| `POST` | `/api/umkm` | Buat profil usaha UMKM baru beserta target plafon & tenor |
| `GET` | `/api/umkm/:id/summary` | Profil usaha, evaluasi SQL (`?plafon=&tenor=`), proposal terakhir, log, & *flagged* |
| `GET` | `/api/transactions` | Daftar transaksi (`?umkm_id=1&flagged=true`) |
| `POST` | `/api/transactions/parse` | Parse teks transaksi natural (`source`: `GROQ` atau `RULE_FALLBACK`) |
| `POST` | `/api/transactions` | Simpan transaksi hasil parsing ke PostgreSQL |
| `PATCH` | `/api/transactions/:id` | Reklasifikasi & konfirmasi transaksi oleh pemilik usaha |
| `POST` | `/api/agent/audit` | Jalankan `kurOrchestrator` -> proposal `PENDING_HUMAN` + `agent_audit_logs` |
| `GET` | `/api/agent/proposals` | Daftar riwayat proposal audit |
| `GET` | `/api/agent/proposals/:id` | Detail proposal, `agent_audit_logs`, dan dossier (jika `APPROVED`) |
| `POST` | `/api/agent/approve/:id` | Persetujuan pemilik -> kalkulasi ulang SQL -> `APPROVED` -> buka dossier |

---

## 5. Panduan Menjalankan Secara Lokal & Seed Reset

### Prasyarat
- **Node.js** v20+ (diuji dengan v24.18.0) & **npm**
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

3. **Siapkan file `.env` di root proyek** dari `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL` dengan password PostgreSQL lokal Anda. Untuk menguji mode fallback tanpa API key, biarkan `GROQ_API_KEY=` kosong:
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_ORIGIN=http://localhost:5173
   DATABASE_URL=postgresql://postgres:PASSWORD_ANDA@localhost:5432/siagakur_db
   GROQ_API_KEY=
   GROQ_MODEL=llama-3.3-70b-versatile
   GROQ_TIMEOUT_MS=5000
   ```

4. **Instal dependensi backend dan frontend:**
   ```bash
   npm install --prefix server
   npm install --prefix client
   ```

5. **Pasang skema tabel, SQL Stored Functions, dan data demo awal:**
   ```bash
   npm run db:setup --prefix server
   ```
   Jika ingin mengembalikan database ke kondisi demo awal yang bersih (2 profil contoh UMKM, 24 transaksi, 6 item *flagged*: 4 pada Dapur Katering Ibu Sari dan 2 pada Toko Sembako Berkah Jaya) kapan saja sebelum presentasi atau rekam video:
   ```bash
   npm run db:reset --prefix server
   ```

6. **Jalankan backend & frontend secara bersamaan (2 terminal):**
   ```bash
   # Terminal 1 (Backend di http://localhost:5000)
   npm run dev --prefix server

   # Terminal 2 (Frontend di http://localhost:5173)
   npm run dev --prefix client
   ```
   Buka `http://localhost:5173` di browser.

---

## 6. Panduan Pengujian Mode `RULE_FALLBACK` vs `GROQ`

SiagaKur dirancang tetap berjalan 100% stabil baik saat `GROQ_API_KEY` diisi maupun dikosongkan.

### A. Menguji Mode `RULE_FALLBACK` (Default Saat `GROQ_API_KEY` Kosong)
Jalankan skrip verifikasi otomatis:
```bash
npm run test:ai --prefix server
```
Skrip ini memverifikasi dua skenario secara otomatis:
- **Scenario A:** Saat `GROQ_API_KEY` kosong, `"Jual katering 1.2jt"` ter-parse sebagai `INCOME` (`1200000`) dan `"Ambil 200rb buat pulsa pribadi"` ter-parse sebagai `PRIVE` (`200000`, `is_flagged: true`), keduanya dengan `source: "RULE_FALLBACK"`. Narasi audit juga tetap terbentuk menggunakan angka SQL.
- **Scenario B:** Saat `GROQ_TIMEOUT_MS=1`, `groqClient.js` membatalkan request via `AbortController` dan beralih mulus ke `ruleFallback.js` tanpa melempar error.

### B. Menguji Mode `GROQ` Live Setelah `GROQ_API_KEY` Diisi
1. Dapatkan API key dari [Groq Console](https://console.groq.com/) lalu isi pada file `.env` di root proyek:
   ```env
   GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
   GROQ_MODEL=llama-3.3-70b-versatile
   GROQ_TIMEOUT_MS=5000
   ```
2. Jalankan kembali uji otomatis untuk memverifikasi **Scenario C (Live GROQ)**:
   ```bash
   npm run test:ai --prefix server
   ```
   Pastikan output mencetak `PASS: Live GROQ parsing & narrative succeeded` beserta nilai `latency_ms`.
3. Cek langsung di UI (`http://localhost:5173`):
   - Badge di header berubah dari `Parser: RULE_FALLBACK` menjadi **`Parser: GROQ`**.
   - Saat menekan **Analisis Teks**, preview transaksi menampilkan **`Sumber: GROQ`**.
   - Setelah menekan **Jalankan Audit KUR**, proposal menampilkan **`Narasi: GROQ`**, dan `agent_audit_logs` mencatat langkah `NARRATIVE_GENERATION` dengan sumber `GROQ`.

---

## 7. Panduan Deployment Produksi (Neon + Render/Railway + Vercel)

### Langkah 1: Setup Database PostgreSQL Cloud di Neon
1. Buat proyek baru di [Neon](https://neon.tech/) (region Singapore / terdekat).
2. Salin *Connection String* (`postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require`).
3. Jalankan migrasi skema & seed data ke Neon langsung dari terminal lokal (backend sudah mengaktifkan SSL otomatis jika `NODE_ENV=production` atau URL mengandung `sslmode=require`):
   - **PowerShell (Windows):**
     ```powershell
     $env:DATABASE_URL="postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require"
     npm run db:setup --prefix server
     ```
   - **Bash (macOS/Linux):**
     ```bash
     DATABASE_URL="postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require" npm run db:setup --prefix server
     ```

### Langkah 2: Deploy Backend (`server/`) ke Render atau Railway
1. Hubungkan repositori `https://github.com/ererew/siagakur` ke [Render](https://render.com/) (**Web Service**) atau [Railway](https://railway.app/).
2. Atur konfigurasi build & start:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Isi **Environment Variables** pada dashboard Render/Railway:

   | Variable | Contoh Nilai Produksi |
   | :--- | :--- |
   | `NODE_ENV` | `production` |
   | `PORT` | `5000` *(atau biarkan otomatis dari platform)* |
   | `DATABASE_URL` | `postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require` |
   | `CLIENT_ORIGIN` | `https://siagakur.vercel.app,http://localhost:5173` *(pisahkan koma untuk multi-origin)* |
   | `GROQ_API_KEY` | `gsk_...` *(opsional; bila kosong tetap jalan di `RULE_FALLBACK`)* |
   | `GROQ_MODEL` | `llama-3.3-70b-versatile` |
   | `GROQ_TIMEOUT_MS` | `5000` |

4. Setelah deploy aktif, buka `https://<domain-backend-anda>/api/health` dan pastikan respons JSON menampilkan `"status": "ok"` serta `"db": "connected"`.

### Langkah 3: Deploy Frontend (`client/`) ke Vercel
1. Impor repositori `https://github.com/ererew/siagakur` di [Vercel](https://vercel.com/).
2. Atur konfigurasi proyek:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Tambahkan **Environment Variable** di Vercel (lihat juga `client/.env.example`):
   - `VITE_API_BASE_URL` = `https://<domain-backend-anda>/api`
4. Deploy lalu salin domain Vercel yang dihasilkan (mis. `https://siagakur.vercel.app`), kemudian pastikan domain tersebut sudah tercantum di `CLIENT_ORIGIN` pada backend Render/Railway (redeploy backend bila perlu agar header CORS sinkron).

---

## 8. Panduan Alur Video Demo (3–5 Menit)

1. **Pembukaan & Konteks Multi-Profil (0:00–0:45):** Tunjukkan 1 Workspace Utama **Pembukuan dan Simulasi KUR UMKM**, badge `Profil Contoh Aktif` pada **Dapur Katering Ibu Sari**, pergantian profil ke **Toko Sembako Berkah Jaya** (atau modal **+ Profil Usaha Baru**), indikator database terhubung, dan Dossier Siap-Bank yang masih `TERKUNCI`.
2. **Pembukuan Cepat & Transparansi AI/Fallback (0:45–1:45):** Masukkan transaksi `"Jual katering 1.2jt"` dan `"Ambil 200rb buat pulsa pribadi"`, perlihatkan badge sumber (`GROQ` / `RULE_FALLBACK`) serta deteksi otomatis *prive*.
3. **Audit Agen & Gerbang HITL (1:45–3:00):** Klik **Jalankan Audit KUR**, perlihatkan agen berhenti di `PENDING_HUMAN`, buka detail `agent_audit_logs`, lalu tinjau & reklasifikasi transaksi meragukan (mis. transfer Pak Budi + transaksi *prive*).
4. **Persetujuan Pemilik & Dossier Siap-Bank (3:00–4:15):** Klik **Setujui Dossier KUR**, tunjukkan skor KUR naik secara deterministik melalui SQL, log `HUMAN_APPROVED` tercatat, dan **Dossier KUR Siap-Bank** otomatis terbuka serta siap dicetak/disimpan sebagai PDF.
