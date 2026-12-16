---
description: Aturan arsitektur, keamanan, AI fallback, dan Human-in-the-Loop untuk proyek SiagaKur (PADECO 2026).
---

# SiagaKur — Antigravity Workspace Rules

Semua agen dan kontributor yang bekerja di repositori **SiagaKur** wajib mematuhi aturan berikut. Selalu rujuk `PRD.md` sebagai acuan utama arsitektur dan ruang lingkup proyek.

## 1. Kendali Pemilik Kode & Persetujuan Rencana (Plan Approval)
- **Wajib minta persetujuan rencana (*plan*)** terlebih dahulu sebelum membuat atau memodifikasi banyak file sekaligus (3+ file atau perubahan struktural/skema).
- Jelaskan ringkas file apa yang akan diubah, tujuannya, dan dampaknya agar pemilik proyek memegang kendali penuh (*code ownership*).
- Kerjakan perubahan secara bertahap dan terverifikasi; hindari menghasilkan kode massal yang tidak diminta.

## 2. Arsitektur Modular Wajib
- **Backend (`server/`)** wajib memisahkan tanggung jawab secara tegas ke folder berikut:
  - `server/src/routes/` — definisi endpoint Express dan validasi input ringan.
  - `server/src/services/` — orkestrasi akses database & logika domain non-AI.
  - `server/src/agent/` — `groqClient.js`, `ruleFallback.js`, dan `kurOrchestrator.js`.
  - `server/src/lib/` — utilitas bersama (pool PostgreSQL, error handler, formatter, env config).
  - `server/db/` — `schema.sql`, `seed.sql`, dan script migrasi/setup database.
- **Frontend (`client/`)** difokuskan pada **1 Workspace Utama** yang bersih dan terstruktur (Panel Pembukuan Cepat, Panel Agent Pipeline & HITL, Panel Simulasi & Skor KUR), dengan pemisahan komponen UI dan layer pemanggilan API.
- Dilarang menumpuk logika routing, query SQL, dan pemanggilan LLM dalam satu file.

## 3. Batas Tanggung Jawab AI vs SQL (Zero Financial Hallucination)
- **Dilarang keras** menggunakan Groq/LLM untuk menghitung omzet, beban, *prive*, laba bersih, angsuran KUR, DSR (%), skor KUR (`0–100`), atau rekomendasi plafon/tenor.
- Seluruh perhitungan finansial dan scoring KUR **wajib dieksekusi secara deterministik melalui PostgreSQL Stored Functions**.
- Groq API hanya boleh digunakan untuk:
  1. Parsing teks natural transaksi menjadi objek JSON terstruktur.
  2. Menyusun narasi evaluasi/ringkasan dari angka yang sudah dihitung SQL.

## 4. Resilience & Rule-Based Fallback Wajib
- Setiap panggilan ke Groq API di `groqClient.js` **wajib** memiliki timeout ketat (menggunakan `AbortController` dengan batas `GROQ_TIMEOUT_MS`, default `5000ms`).
- Jika Groq timeout, mengembalikan error/JSON tidak valid, atau `GROQ_API_KEY` kosong, sistem **wajib otomatis beralih** ke `ruleFallback.js` tanpa membuat request gagal.
- Setiap output parsing dan narasi **wajib** menyertakan metadata sumber secara eksplisit: `source: "GROQ"` atau `source: "RULE_FALLBACK"` agar transparan di API dan UI.

## 5. Human-in-the-Loop (HITL) & Auditability
- `kurOrchestrator.js` **wajib berhenti pada status `PENDING_HUMAN`** setelah menghasilkan proposal audit. Agen **dilarang keras** melakukan auto-approve.
- Status proposal hanya boleh berubah ke `APPROVED` melalui aksi eksplisit pemilik usaha pada endpoint persetujuan (`POST /api/agent/approve/:id`), yang memicu kalkulasi ulang deterministik di SQL.
- Setiap tahapan eksekusi agen (SQL evaluation, anomaly check, Groq/fallback narrative, status transition) **wajib dicatat** ke tabel `agent_audit_logs`.

## 6. Kualitas Kode, Keamanan & Kebersihan Repo
- **Dilarang** meng-commit file `.env` atau menuliskan kredensial/API key secara hardcoded. Gunakan `.env.example` sebagai dokumentasi variabel lingkungan.
- Gunakan *parameterized query* (`$1, $2, ...`) pada seluruh query `pg` untuk mencegah SQL injection.
- Hindari *AI slop*: jangan menambah dependensi yang tidak dibutuhkan, jangan menulis komentar generik yang hanya mengulang kode, dan jaga agar setiap fungsi ringkas, jelas, dan mudah dijelaskan saat presentasi final.
