# PRD: SiagaKur (Ekosistem Pembukuan, Audit HITL & Kesiapan KUR UMKM)

> Blueprint proyek **SiagaKur** untuk kompetisi **PADECO 2026** (periode karya baru: 17-23 Desember 2026).

---

## 1. Ringkasan Produk

**SiagaKur** adalah platform web pembukuan bahasa alami, evaluasi kelayakan Kredit Usaha Rakyat (KUR) berbasis SQL deterministik, dan verifikasi **Human-in-the-Loop (HITL)** yang menghubungkan 4 pemangku kepentingan ekosistem KUR UMKM secara aman dan berorientasi privasi:

1. **Pemilik UMKM (`UMKM_OWNER`):** Mencatat transaksi harian dengan bahasa sehari-hari, memisahkan beban usaha dari pengeluaran pribadi (*prive*), mengecek laporan laba rugi & ambang PPh Final UMKM (PP 55/2022), menjalankan audit agen yang berhenti di gerbang persetujuan manusia (`PENDING_HUMAN -> APPROVED`), dan memegang kendali penuh atas izin berbagi berkas ke bank (`bank_consent`).
2. **Pembina UMKM / Dinas (`PEMBINA_UMKM`):** Memantau persebaran skor kesiapan KUR secara agregat per kecamatan/wilayah (tanpa mengintip transaksi mentah individu), memprioritaskan pendampingan UMKM binaan, dan memonitor aktivitas harian ekosistem.
3. **Mitra Bank Penyalur KUR (`BANK_ANALYST`):** Meninjau **Dossier KUR Siap-Bank** hanya dari UMKM yang telah memberi izin eksplisit (`bank_consent = TRUE`) serta mencatat status verifikasi penyaluran (`MENUNGGU_REVIEW`, `DISETUJUI_BANK`, `PERLU_REVISI`, `DITOLAK_BANK`).
4. **Administrator Sistem (`SUPER_ADMIN`):** Mengelola peran pengguna (non-super-admin) dan mengawasi observabilitas nyata dari database PostgreSQL, telemetri pemanggilan `GROQ` vs `RULE_FALLBACK`, serta log error server.

---

## 2. Arsitektur & Tech Stack

| Layer | Teknologi | Struktur Direktori |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite 6 + Tailwind CSS v4 + GSAP + Motion + Rough Notation | `client/src/{components,pages,context,api,lib,utils}/` |
| **Backend** | Node.js (ESM, built-in `node:crypto` scrypt + HMAC-SHA256 JWT) + Express 4 + `pg` + `dotenv` + `cors` | `server/src/{routes,services,agent,lib}/` |
| **Database** | PostgreSQL lokal (`siagakur_db`), produksi di Neon PostgreSQL | `server/db/{schema.sql,seed.sql,setup.js}` |
| **AI & Fallback** | Groq API (`llama-3.3-70b-versatile`) + Rule-Based Fallback | `server/src/agent/{groqClient,ruleFallback,kurOrchestrator}.js` |

### Prinsip Pemisahan Tanggung Jawab (Zero Financial Hallucination)
- **PostgreSQL Stored Functions (100% Deterministik):** Menangani seluruh perhitungan finansial, pemisahan *prive*, angsuran anuitas KUR (default 6%/tahun), *Debt Service Ratio* (DSR %), Skor Kesiapan KUR (`0-100`) beserta rincian 4 komponen skor, estimasi PPh Final UMKM 0,5% (ambang bebas Rp 500 juta/tahun untuk WP Orang Pribadi), agregasi kelayakan wilayah Pembina, dan metrik ukuran database.
- **Groq API + `ruleFallback.js`:** Hanya digunakan untuk parsing teks transaksi natural menjadi JSON dan menyusun narasi evaluasi dari angka hasil SQL, dilindungi `AbortController` (`GROQ_TIMEOUT_MS=5000`), metadata eksplisit `source: "GROQ" | "RULE_FALLBACK"`, serta pencatatan ke `ai_invocation_logs`.

---

## 3. Skema Database Inti (`siagakur_db`)

1. **`users`**: Akun multi-peran (`email`, `password_hash`, `full_name`, `role` [`UMKM_OWNER` | `PEMBINA_UMKM` | `BANK_ANALYST` | `SUPER_ADMIN`], `organization_name`).
2. **`umkm_profiles`**: Profil usaha (`user_id`, `business_name`, `owner_name`, `sector`, `district`, `address`, `phone`, `taxpayer_type` [`ORANG_PRIBADI` | `BADAN_USAHA`], `has_nib`, `has_pirt`, `has_halal`, `bank_consent`, `target_plafon`, `target_tenor`, `annual_interest_rate`).
3. **`transactions`**: Catatan kas (`umkm_id`, `raw_text`, `tx_type` [`INCOME` | `EXPENSE` | `PRIVE`], `category`, `amount`, `tx_date`, `is_flagged`, `flag_reason`, `parse_source`, `reviewed_by_human`).
4. **`kur_audit_proposals`** & **`agent_audit_logs`**: Proposal audit agen (`PENDING_HUMAN` | `APPROVED` | `REJECTED`) dan jejak langkah eksekusi transparan.
5. **`bank_reviews`**: Status verifikasi analis bank atas UMKM yang menyalakan `bank_consent` (`status` [`MENUNGGU_REVIEW` | `DISETUJUI_BANK` | `PERLU_REVISI` | `DITOLAK_BANK`], `reviewed_plafon`, `reviewed_tenor`, `reviewer_note`, `reviewed_by`).
6. **`user_activity_logs`**, **`ai_invocation_logs`**, & **`system_error_logs`**: Pencatatan aktivitas nyata pengguna lintas peran, telemetri pemanggilan LLM/fallback, dan log error server untuk observabilitas sistem.

### Stored Functions PostgreSQL
- `fn_calculate_kur_installment(p_plafon, p_tenor_months, p_annual_rate)`
- `fn_evaluate_kur_readiness(p_umkm_id, p_plafon, p_tenor)` (mengembalikan metrik kas, laba, DSR, skor total, rincian 4 sub-skor, rekomendasi plafon/tenor, dan estimasi PPh Final tahunan)
- `fn_pembina_aggregate_stats()` (statistik agregat ekosistem, rata-rata skor per kecamatan, dan tren UMKM aktif per bulan)

### 8 Akun Seed Demo (`seed.sql`, password: `siagakur123`)
- **5 Akun `UMKM_OWNER`:**
  1. `sari.katering@siagakur.id` : **Dapur Katering Ibu Sari** (Kec. Coblong, 15 transaksi, 4 *flagged*, demo utama HITL)
  2. `rahmat.sembako@siagakur.id` : **Toko Sembako Berkah Jaya** (Kec. Buahbatu, 9 transaksi, `bank_consent = TRUE`, Dossier `APPROVED` & status Bank `DISETUJUI_BANK`)
  3. `rina.batik@siagakur.id` : **Galeri Tenun & Batik Priangan** (Kec. Lengkong, 12 transaksi omzet menengah-atas untuk uji laporan laba rugi & ambang PPh Final Rp 500 juta/tahun)
  4. `reza.kopi@siagakur.id` : **Kedai Kopi & Kudapan Braga** (Kec. Cicendo, 10 transaksi harian aktif dengan item *prive* yang perlu dirapikan)
  5. `usaha.baru@siagakur.id` : **Warung Harian Mekar Baru** (Kec. Sukajadi, akun baru 3 transaksi kecil untuk uji kondisi awal *Belum Siap*)
- **1 Akun `PEMBINA_UMKM`:** `pembina@siagakur.id` (Dinas Koperasi & Usaha Kecil)
- **1 Akun `BANK_ANALYST`:** `analis.bank@siagakur.id` (Unit Analis KUR Mitra Perbankan)
- **1 Akun `SUPER_ADMIN`:** `admin@siagakur.id` (Administrator Sistem SiagaKur)

---

## 4. Kontrak Endpoint API Modular

- **Publik & Kesehatan:** `GET /api/health`, `GET /api/public/stats`
- **Autentikasi:** `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `GET /api/auth/demo-accounts`
- **Workspace UMKM & HITL:** `GET /api/umkm`, `POST /api/umkm`, `GET /api/umkm/:id/summary`, `PATCH /api/umkm/:id/settings`, `GET /api/transactions`, `POST /api/transactions/parse`, `POST /api/transactions`, `PATCH /api/transactions/:id`, `POST /api/agent/audit`, `GET /api/agent/proposals`, `POST /api/agent/approve/:id`
- **Portal Pembina UMKM:** `GET /api/pembina/aggregate`, `GET /api/pembina/priorities`, `GET /api/pembina/activities`
- **Portal Mitra Bank:** `GET /api/bank/submissions`, `PATCH /api/bank/submissions/:umkmId/review`
- **Portal Super Admin:** `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `GET /api/admin/system`

---

## 5. Milestone & 4 Berkas Pengumpulan PADECO 2026

Seluruh kode dikembangkan pada masa pengerjaan lomba **17-23 Desember 2026**, dengan 4 berkas pengumpulan:
1. **Repository GitHub Publik** (`https://github.com/ererew/siagakur`)
2. **Link Live Deployment** (Vercel + Render/Railway + Neon PostgreSQL)
3. **README Cara Pakai** (`README.md`)
4. **Video Demo (3-5 Menit)**
