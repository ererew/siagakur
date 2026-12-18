-- Seed data SiagaKur: 8 Akun (4 Peran: 5 UMKM Owner, 1 Pembina UMKM, 1 Analis Bank, 1 Super Admin)
-- Seluruh akun demo menggunakan password: siagakur123

INSERT INTO users (email, password_hash, full_name, role, organization_name)
SELECT v.email, v.password_hash, v.full_name, v.role, v.organization_name
FROM (
  VALUES
    (
      'sari.katering@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Ibu Sari Wulandari',
      'UMKM_OWNER',
      'Dapur Katering Ibu Sari'
    ),
    (
      'rahmat.sembako@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Bapak Rahmat Hidayat',
      'UMKM_OWNER',
      'Toko Sembako Berkah Jaya'
    ),
    (
      'rina.batik@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Ibu Rina Kartika',
      'UMKM_OWNER',
      'Galeri Tenun & Batik Priangan'
    ),
    (
      'reza.kopi@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Reza Firmansyah',
      'UMKM_OWNER',
      'Kedai Kopi & Kudapan Braga'
    ),
    (
      'usaha.baru@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Ibu Dewi Lestari',
      'UMKM_OWNER',
      'Warung Harian Mekar Baru'
    ),
    (
      'pembina@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Hendra Saputra',
      'PEMBINA_UMKM',
      'Dinas Koperasi & Usaha Kecil'
    ),
    (
      'analis.bank@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Nadia Permata',
      'BANK_ANALYST',
      'Unit Analis KUR Mitra Perbankan'
    ),
    (
      'admin@siagakur.id',
      'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$a6c45ab2f2fbbc4221fb12eec490c88e296954b40d6ee8b0cbbd1c45ce7d0da2b31b05c82b26cb575d8277540b8584f6088a14f00df34dab34d242d5f25bff27',
      'Administrator SiagaKur',
      'SUPER_ADMIN',
      'Tim Operasional SiagaKur'
    )
) AS v(email, password_hash, full_name, role, organization_name)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = v.email);

-- 1. Dapur Katering Ibu Sari (Profil Utama Demo HITL: 15 transaksi, 4 flagged, skor awal 78/100)
INSERT INTO umkm_profiles (
  user_id, business_name, owner_name, sector, district, address, phone,
  taxpayer_type, has_nib, has_pirt, has_halal, bank_consent,
  target_plafon, target_tenor, annual_interest_rate
)
SELECT
  (SELECT id FROM users WHERE email = 'sari.katering@siagakur.id'),
  'Dapur Katering Ibu Sari',
  'Ibu Sari Wulandari',
  'Kuliner & Katering Rumahan',
  'Coblong',
  'Jl. Tubagus Ismail Raya No. 24, Coblong',
  '081221459801',
  'ORANG_PRIBADI',
  TRUE, TRUE, TRUE, FALSE,
  25000000, 24, 6.00
WHERE NOT EXISTS (
  SELECT 1 FROM umkm_profiles WHERE business_name = 'Dapur Katering Ibu Sari'
);

-- 2. Toko Sembako Berkah Jaya (Bank Consent AKTIF + Dossier APPROVED + Status Bank DISETUJUI_BANK)
INSERT INTO umkm_profiles (
  user_id, business_name, owner_name, sector, district, address, phone,
  taxpayer_type, has_nib, has_pirt, has_halal, bank_consent,
  target_plafon, target_tenor, annual_interest_rate
)
SELECT
  (SELECT id FROM users WHERE email = 'rahmat.sembako@siagakur.id'),
  'Toko Sembako Berkah Jaya',
  'Bapak Rahmat Hidayat',
  'Perdagangan Eceran & Sembako',
  'Buahbatu',
  'Jl. Margacinta No. 88, Buahbatu',
  '081320984412',
  'ORANG_PRIBADI',
  TRUE, FALSE, TRUE, TRUE,
  15000000, 18, 6.00
WHERE NOT EXISTS (
  SELECT 1 FROM umkm_profiles WHERE business_name = 'Toko Sembako Berkah Jaya'
);

-- 3. Galeri Tenun & Batik Priangan (Omzet > Rp 500 juta/tahun untuk uji PPh Final + Menunggu Review Bank)
INSERT INTO umkm_profiles (
  user_id, business_name, owner_name, sector, district, address, phone,
  taxpayer_type, has_nib, has_pirt, has_halal, bank_consent,
  target_plafon, target_tenor, annual_interest_rate
)
SELECT
  (SELECT id FROM users WHERE email = 'rina.batik@siagakur.id'),
  'Galeri Tenun & Batik Priangan',
  'Ibu Rina Kartika',
  'Kriya Tekstil & Busana',
  'Lengkong',
  'Jl. Buah Batu Dalam No. 15, Lengkong',
  '081122678310',
  'ORANG_PRIBADI',
  TRUE, TRUE, FALSE, TRUE,
  75000000, 36, 6.00
WHERE NOT EXISTS (
  SELECT 1 FROM umkm_profiles WHERE business_name = 'Galeri Tenun & Batik Priangan'
);

-- 4. Kedai Kopi & Kudapan Braga (Transaksi harian aktif kecil-menengah dengan item prive perlu pendampingan)
INSERT INTO umkm_profiles (
  user_id, business_name, owner_name, sector, district, address, phone,
  taxpayer_type, has_nib, has_pirt, has_halal, bank_consent,
  target_plafon, target_tenor, annual_interest_rate
)
SELECT
  (SELECT id FROM users WHERE email = 'reza.kopi@siagakur.id'),
  'Kedai Kopi & Kudapan Braga',
  'Reza Firmansyah',
  'Kedai Minuman & Kuliner Harian',
  'Cicendo',
  'Jl. Pasirkaliki No. 41, Cicendo',
  '085721339044',
  'ORANG_PRIBADI',
  TRUE, FALSE, FALSE, FALSE,
  28000000, 24, 6.00
WHERE NOT EXISTS (
  SELECT 1 FROM umkm_profiles WHERE business_name = 'Kedai Kopi & Kudapan Braga'
);

-- 5. Warung Harian Mekar Baru (Usaha baru daftar dengan 3 transaksi awal: uji status Belum Siap & prioritas Tinggi)
INSERT INTO umkm_profiles (
  user_id, business_name, owner_name, sector, district, address, phone,
  taxpayer_type, has_nib, has_pirt, has_halal, bank_consent,
  target_plafon, target_tenor, annual_interest_rate
)
SELECT
  (SELECT id FROM users WHERE email = 'usaha.baru@siagakur.id'),
  'Warung Harian Mekar Baru',
  'Ibu Dewi Lestari',
  'Usaha Mikro Umum',
  'Sukajadi',
  'Jl. Sukagalih No. 19, Sukajadi',
  '082119884502',
  'ORANG_PRIBADI',
  FALSE, FALSE, FALSE, FALSE,
  12000000, 18, 6.00
WHERE NOT EXISTS (
  SELECT 1 FROM umkm_profiles WHERE business_name = 'Warung Harian Mekar Baru'
);

-- Transaksi Profil 1: Dapur Katering Ibu Sari (15 transaksi, 4 flagged)
INSERT INTO transactions (
  umkm_id, raw_text, tx_type, category, amount, tx_date,
  is_flagged, flag_reason, parse_source, reviewed_by_human
)
SELECT
  p.id, v.raw_text, v.tx_type, v.category, v.amount, v.tx_date,
  v.is_flagged, v.flag_reason, 'RULE_FALLBACK', v.reviewed_by_human
FROM umkm_profiles p
CROSS JOIN (
  VALUES
    ('Terima pelunasan katering rapat dinas 140 box 4.2jt', 'INCOME', 'Penjualan Katering', 4200000, DATE '2026-10-05', FALSE, NULL, TRUE),
    ('Belanja beras, daging, ayam, dan bumbu dapur Oktober 6.2jt', 'EXPENSE', 'Bahan Baku', 6200000, DATE '2026-10-06', FALSE, NULL, TRUE),
    ('Jual paket nasi kotak pengajian 125 porsi 3.8jt', 'INCOME', 'Penjualan Katering', 3800000, DATE '2026-10-18', FALSE, NULL, TRUE),
    ('Ambil 200rb buat pulsa pribadi', 'PRIVE', 'Keperluan Pribadi', 200000, DATE '2026-10-22', TRUE, 'Terdeteksi pengeluaran pribadi (prive) yang perlu dipisahkan dari kas usaha', FALSE),
    ('Order prasmanan arisan komplek 3.1jt', 'INCOME', 'Penjualan Katering', 3100000, DATE '2026-10-27', FALSE, NULL, TRUE),

    ('Pelunasan katering seminar kampus 160 box 4.8jt', 'INCOME', 'Penjualan Katering', 4800000, DATE '2026-11-04', FALSE, NULL, TRUE),
    ('Belanja bahan baku katering, gas LPG, dan kemasan November 6.8jt', 'EXPENSE', 'Bahan Baku & Kemasan', 6800000, DATE '2026-11-05', FALSE, NULL, TRUE),
    ('Tarik kas 450rb bayar listrik rumah dan jajan anak', 'PRIVE', 'Keperluan Rumah Tangga', 450000, DATE '2026-11-12', TRUE, 'Pencampuran dana usaha untuk tagihan rumah tangga dan kebutuhan anak', FALSE),
    ('Jual tumpeng dan snack box acara kantor 3.9jt', 'INCOME', 'Penjualan Katering', 3900000, DATE '2026-11-16', FALSE, NULL, TRUE),
    ('Order katering harian mingguan pelanggan tetap 3.5jt', 'INCOME', 'Penjualan Katering', 3500000, DATE '2026-11-28', FALSE, NULL, TRUE),

    ('Terima pelunasan katering pernikahan 200 porsi 5.4jt', 'INCOME', 'Penjualan Katering', 5400000, DATE '2026-12-03', FALSE, NULL, TRUE),
    ('Beli bahan baku katering Desember dan upah 2 asisten dapur 7.4jt', 'EXPENSE', 'Bahan Baku & Upah', 7400000, DATE '2026-12-04', FALSE, NULL, TRUE),
    ('Beli kado ultah keponakan 350rb dari laci kas', 'PRIVE', 'Keperluan Pribadi', 350000, DATE '2026-12-08', TRUE, 'Penggunaan laci kas usaha untuk hadiah pribadi', FALSE),
    ('Jual paket katering akhir tahun kantor cabang 5.8jt', 'INCOME', 'Penjualan Katering', 5800000, DATE '2026-12-10', FALSE, NULL, TRUE),
    ('Transfer 1.2jt ke Pak Budi tanpa keterangan jelas', 'EXPENSE', 'Lain-lain Perlu Klarifikasi', 1200000, DATE '2026-12-14', TRUE, 'Transfer nominal besar tanpa keterangan usaha yang jelas; perlu verifikasi apakah supplier atau prive', FALSE)
) AS v(raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, reviewed_by_human)
WHERE p.business_name = 'Dapur Katering Ibu Sari'
  AND NOT EXISTS (SELECT 1 FROM transactions WHERE umkm_id = p.id);

-- Transaksi Profil 2: Toko Sembako Berkah Jaya (9 transaksi terverifikasi)
INSERT INTO transactions (
  umkm_id, raw_text, tx_type, category, amount, tx_date,
  is_flagged, flag_reason, parse_source, reviewed_by_human
)
SELECT
  p.id, v.raw_text, v.tx_type, v.category, v.amount, v.tx_date,
  v.is_flagged, v.flag_reason, 'RULE_FALLBACK', v.reviewed_by_human
FROM umkm_profiles p
CROSS JOIN (
  VALUES
    ('Penjualan harian beras, minyak goreng, dan gula Oktober 7.8jt', 'INCOME', 'Penjualan Ritel Sembako', 7800000, DATE '2026-10-08', FALSE, NULL, TRUE),
    ('Kulakan beras 50 karung dan minyak goreng kemasan 5.1jt', 'EXPENSE', 'Kulakan Stok Dagangan', 5100000, DATE '2026-10-12', FALSE, NULL, TRUE),
    ('Ambil kas toko 300rb untuk servis motor pribadi', 'PRIVE', 'Keperluan Pribadi', 300000, DATE '2026-10-20', TRUE, 'Penggunaan kas toko untuk perbaikan kendaraan pribadi (prive)', TRUE),
    ('Pendapatan grosir sembako warung langganan November 8.4jt', 'INCOME', 'Penjualan Grosir Sembako', 8400000, DATE '2026-11-06', FALSE, NULL, TRUE),
    ('Belanja stok tepung, telur, kopi, dan sewa kios November 5.6jt', 'EXPENSE', 'Stok & Sewa Kios', 5600000, DATE '2026-11-11', FALSE, NULL, TRUE),
    ('Penjualan paket sembako mingguan pelanggan tetap 4.1jt', 'INCOME', 'Penjualan Ritel Sembako', 4100000, DATE '2026-11-24', FALSE, NULL, TRUE),
    ('Penjualan paket sembako akhir tahun dan kebutuhan dapur 9.2jt', 'INCOME', 'Penjualan Ritel Sembako', 9200000, DATE '2026-12-05', FALSE, NULL, TRUE),
    ('Restok sembako Desember dari distributor utama 6.2jt', 'EXPENSE', 'Kulakan Stok Dagangan', 6200000, DATE '2026-12-09', FALSE, NULL, TRUE),
    ('Pelunasan nota stok kemasan dan karung toko 850rb', 'EXPENSE', 'Operasional & Kemasan', 850000, DATE '2026-12-13', FALSE, NULL, TRUE)
) AS v(raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, reviewed_by_human)
WHERE p.business_name = 'Toko Sembako Berkah Jaya'
  AND NOT EXISTS (SELECT 1 FROM transactions WHERE umkm_id = p.id);

-- Transaksi Profil 3: Galeri Tenun & Batik Priangan (12 transaksi 6 bulan, total omzet Rp 542.000.000 > ambang Rp 500 juta)
INSERT INTO transactions (
  umkm_id, raw_text, tx_type, category, amount, tx_date,
  is_flagged, flag_reason, parse_source, reviewed_by_human
)
SELECT
  p.id, v.raw_text, v.tx_type, v.category, v.amount, v.tx_date,
  v.is_flagged, v.flag_reason, 'RULE_FALLBACK', v.reviewed_by_human
FROM umkm_profiles p
CROSS JOIN (
  VALUES
    ('Penjualan seragam batik instansi dan butik Juli 88jt', 'INCOME', 'Penjualan Grosir Batik', 88000000, DATE '2026-07-18', FALSE, NULL, TRUE),
    ('Belanja kain mori, benang tenun, dan pewarna alam Juli 54jt', 'EXPENSE', 'Bahan Baku Tekstil', 54000000, DATE '2026-07-22', FALSE, NULL, TRUE),
    ('Pesanan kain tenun pameran kriya Agustus 92jt', 'INCOME', 'Penjualan Pameran & Galeri', 92000000, DATE '2026-08-19', FALSE, NULL, TRUE),
    ('Upah perajin batik tulis dan operasional workshop Agustus 57jt', 'EXPENSE', 'Upah Tenaga Kerja', 57000000, DATE '2026-08-25', FALSE, NULL, TRUE),
    ('Pelunasan pesanan seragam batik korporat September 86jt', 'INCOME', 'Penjualan Korporat', 86000000, DATE '2026-09-15', FALSE, NULL, TRUE),
    ('Pembelian bahan sutra, malam batik, dan kemasan September 53jt', 'EXPENSE', 'Bahan Baku & Kemasan', 53000000, DATE '2026-09-21', FALSE, NULL, TRUE),
    ('Penjualan koleksi batik tulis Oktober 91jt', 'INCOME', 'Penjualan Galeri', 91000000, DATE '2026-10-14', FALSE, NULL, TRUE),
    ('Biaya produksi, sewa galeri, dan pengiriman Oktober 56jt', 'EXPENSE', 'Produksi & Sewa Galeri', 56000000, DATE '2026-10-24', FALSE, NULL, TRUE),
    ('Order seragam batik kementerian dan suvenir November 90jt', 'INCOME', 'Penjualan Korporat', 90000000, DATE '2026-11-17', FALSE, NULL, TRUE),
    ('Belanja bahan kain katun primisima dan upah perajin November 55jt', 'EXPENSE', 'Bahan Baku & Upah', 55000000, DATE '2026-11-23', FALSE, NULL, TRUE),
    ('Penjualan koleksi akhir tahun galeri dan mitra hotel Desember 95jt', 'INCOME', 'Penjualan Galeri', 95000000, DATE '2026-12-11', FALSE, NULL, TRUE),
    ('Restok kain tenun, pewarna, dan operasional Desember 58jt', 'EXPENSE', 'Bahan Baku Tekstil', 58000000, DATE '2026-12-14', FALSE, NULL, TRUE)
) AS v(raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, reviewed_by_human)
WHERE p.business_name = 'Galeri Tenun & Batik Priangan'
  AND NOT EXISTS (SELECT 1 FROM transactions WHERE umkm_id = p.id);

-- Transaksi Profil 4: Kedai Kopi & Kudapan Braga (10 transaksi, 3 item flagged belum ditinjau)
INSERT INTO transactions (
  umkm_id, raw_text, tx_type, category, amount, tx_date,
  is_flagged, flag_reason, parse_source, reviewed_by_human
)
SELECT
  p.id, v.raw_text, v.tx_type, v.category, v.amount, v.tx_date,
  v.is_flagged, v.flag_reason, 'RULE_FALLBACK', v.reviewed_by_human
FROM umkm_profiles p
CROSS JOIN (
  VALUES
    ('Penjualan kopi susu dan kudapan harian Oktober 5.4jt', 'INCOME', 'Penjualan Kedai', 5400000, DATE '2026-10-15', FALSE, NULL, TRUE),
    ('Beli biji kopi arabika, susu segar, dan cup Oktober 3.9jt', 'EXPENSE', 'Bahan Baku Minuman', 3900000, DATE '2026-10-16', FALSE, NULL, TRUE),
    ('Ambil uang laci 350rb buat cicilan jaket pribadi', 'PRIVE', 'Keperluan Pribadi', 350000, DATE '2026-10-25', TRUE, 'Pengambilan kas kedai untuk belanja pribadi', FALSE),
    ('Omzet kedai kopi mingguan dan pesanan komunitas November 5.8jt', 'INCOME', 'Penjualan Kedai', 5800000, DATE '2026-11-12', FALSE, NULL, TRUE),
    ('Bayar sewa booth kedai, listrik, dan bahan sirup November 4.2jt', 'EXPENSE', 'Sewa & Operasional', 4200000, DATE '2026-11-14', FALSE, NULL, TRUE),
    ('Tarik kas 400rb untuk traktir keluarga akhir pekan', 'PRIVE', 'Keperluan Keluarga', 400000, DATE '2026-11-22', TRUE, 'Pencampuran dana kedai dengan pengeluaran keluarga', FALSE),
    ('Penjualan minuman literan dan snack kantor Desember 6.1jt', 'INCOME', 'Penjualan Kedai', 6100000, DATE '2026-12-06', FALSE, NULL, TRUE),
    ('Belanja bahan baku kopi, susu, dan gaji barista paruh waktu Desember 4.3jt', 'EXPENSE', 'Bahan Baku & Upah', 4300000, DATE '2026-12-08', FALSE, NULL, TRUE),
    ('Transfer 650rb ke rekening teman tanpa keterangan jelas', 'EXPENSE', 'Transfer Perlu Klarifikasi', 650000, DATE '2026-12-12', TRUE, 'Transfer keluar tanpa nota usaha; perlu verifikasi pemilik', FALSE),
    ('Penjualan kopi seduh manual akhir pekan 1.9jt', 'INCOME', 'Penjualan Kedai', 1900000, DATE '2026-12-15', FALSE, NULL, TRUE)
) AS v(raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, reviewed_by_human)
WHERE p.business_name = 'Kedai Kopi & Kudapan Braga'
  AND NOT EXISTS (SELECT 1 FROM transactions WHERE umkm_id = p.id);

-- Transaksi Profil 5: Warung Harian Mekar Baru (2 transaksi awal akun baru)
INSERT INTO transactions (
  umkm_id, raw_text, tx_type, category, amount, tx_date,
  is_flagged, flag_reason, parse_source, reviewed_by_human
)
SELECT
  p.id, v.raw_text, v.tx_type, v.category, v.amount, v.tx_date,
  v.is_flagged, v.flag_reason, 'RULE_FALLBACK', v.reviewed_by_human
FROM umkm_profiles p
CROSS JOIN (
  VALUES
    ('Jual jajanan dan kebutuhan harian warga 950rb', 'INCOME', 'Penjualan Harian', 950000, DATE '2026-12-10', FALSE, NULL, TRUE),
    ('Belanja stok awal sabun, mie instan, dan minuman 780rb', 'EXPENSE', 'Kulakan Stok Awal', 780000, DATE '2026-12-11', FALSE, NULL, TRUE)
) AS v(raw_text, tx_type, category, amount, tx_date, is_flagged, flag_reason, reviewed_by_human)
WHERE p.business_name = 'Warung Harian Mekar Baru'
  AND NOT EXISTS (SELECT 1 FROM transactions WHERE umkm_id = p.id);

-- Seed Proposal APPROVED + Audit Logs untuk Toko Sembako Berkah Jaya & Galeri Tenun & Batik Priangan
INSERT INTO kur_audit_proposals (
  umkm_id, status, requested_plafon, requested_tenor, readiness_score, dsr_percent,
  monthly_installment, monthly_net_profit, total_income, total_expense, total_prive,
  prive_ratio_percent, recommended_plafon, recommended_tenor, flagged_count,
  ai_narrative, narrative_source, approved_at
)
SELECT
  p.id,
  'APPROVED',
  e.requested_plafon,
  e.requested_tenor,
  e.readiness_score,
  e.dsr_percent,
  e.monthly_installment,
  e.monthly_net_profit,
  e.total_income,
  e.total_expense,
  e.total_prive,
  e.prive_ratio_percent,
  e.recommended_plafon,
  e.recommended_tenor,
  e.unreviewed_flagged_count,
  'Dossier KUR telah disetujui pemilik usaha dengan Skor Kesiapan ' || e.readiness_score || '/100. Seluruh arus kas operasional telah dipisahkan dari prive pribadi dan dievaluasi deterministik oleh PostgreSQL.',
  'RULE_FALLBACK',
  NOW() - INTERVAL '1 day'
FROM umkm_profiles p
CROSS JOIN LATERAL fn_evaluate_kur_readiness(p.id) e
WHERE p.business_name IN ('Toko Sembako Berkah Jaya', 'Galeri Tenun & Batik Priangan')
  AND NOT EXISTS (SELECT 1 FROM kur_audit_proposals kp WHERE kp.umkm_id = p.id);

INSERT INTO agent_audit_logs (proposal_id, step_name, step_status, source, latency_ms, payload_json)
SELECT
  kp.id,
  v.step_name,
  v.step_status,
  v.source,
  v.latency_ms,
  v.payload_json::jsonb
FROM kur_audit_proposals kp
CROSS JOIN (
  VALUES
    ('SQL_EVALUATION', 'COMPLETED', 'SQL', 4, '{"stage":"initial_sql"}'),
    ('ANOMALY_CHECK', 'COMPLETED', 'SQL', 2, '{"unreviewed_flagged_count":0}'),
    ('NARRATIVE_GENERATION', 'FALLBACK', 'RULE_FALLBACK', 1, '{"fallback_reason":"SEED_DETERMINISTIC"}'),
    ('HUMAN_APPROVED', 'COMPLETED', 'HUMAN', 0, '{"proposal_status":"APPROVED"}')
) AS v(step_name, step_status, source, latency_ms, payload_json)
WHERE NOT EXISTS (SELECT 1 FROM agent_audit_logs al WHERE al.proposal_id = kp.id);

-- Seed Bank Reviews: Toko Sembako Berkah Jaya (DISETUJUI_BANK) & Galeri Tenun & Batik Priangan (MENUNGGU_REVIEW)
INSERT INTO bank_reviews (
  umkm_id, status, reviewed_plafon, reviewed_tenor, reviewer_note, reviewed_by_user_id, reviewed_at
)
SELECT
  p.id,
  'DISETUJUI_BANK',
  15000000,
  18,
  'Rasio DSR di bawah 25%, riwayat 3 bulan konsisten, NIB dan sertifikasi Halal terverifikasi. Layak pencairan KUR Mikro.',
  (SELECT id FROM users WHERE email = 'analis.bank@siagakur.id'),
  NOW() - INTERVAL '12 hours'
FROM umkm_profiles p
WHERE p.business_name = 'Toko Sembako Berkah Jaya'
  AND NOT EXISTS (SELECT 1 FROM bank_reviews br WHERE br.umkm_id = p.id);

INSERT INTO bank_reviews (
  umkm_id, status, reviewed_plafon, reviewed_tenor, reviewer_note, reviewed_by_user_id, reviewed_at
)
SELECT
  p.id,
  'MENUNGGU_REVIEW',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL
FROM umkm_profiles p
WHERE p.business_name = 'Galeri Tenun & Batik Priangan'
  AND NOT EXISTS (SELECT 1 FROM bank_reviews br WHERE br.umkm_id = p.id);

-- Seed Log Aktivitas Awal Lintas Peran & Telemetri AI Nyata
INSERT INTO user_activity_logs (user_id, actor_name, actor_role, action_type, action_detail, created_at)
SELECT u.id, v.actor_name, v.actor_role, v.action_type, v.action_detail, v.created_at
FROM (
  VALUES
    ('sari.katering@siagakur.id', 'Dapur Katering Ibu Sari', 'UMKM_OWNER', 'CREATE_TRANSACTION', 'Mencatat 15 transaksi pembukuan harian (4 item menunggu verifikasi HITL)', NOW() - INTERVAL '3 hours'),
    ('rahmat.sembako@siagakur.id', 'Toko Sembako Berkah Jaya', 'UMKM_OWNER', 'APPROVE_DOSSIER', 'Menyetujui Dossier KUR dan menyalakan izin berbagi ke Mitra Bank', NOW() - INTERVAL '20 hours'),
    ('analis.bank@siagakur.id', 'Unit Analis KUR Mitra Perbankan', 'BANK_ANALYST', 'BANK_REVIEW', 'Menyetujui verifikasi KUR Toko Sembako Berkah Jaya (Rp 15.000.000, 18 bulan)', NOW() - INTERVAL '12 hours'),
    ('rina.batik@siagakur.id', 'Galeri Tenun & Batik Priangan', 'UMKM_OWNER', 'TOGGLE_BANK_CONSENT', 'Mengaktifkan izin akses Dossier KUR untuk ditinjau analis bank', NOW() - INTERVAL '6 hours'),
    ('pembina@siagakur.id', 'Dinas Koperasi & Usaha Kecil', 'PEMBINA_UMKM', 'VIEW_AGGREGATE', 'Meninjau persebaran skor kesiapan KUR lintas kecamatan', NOW() - INTERVAL '1 hour'),
    ('admin@siagakur.id', 'Administrator SiagaKur', 'SUPER_ADMIN', 'SYSTEM_CHECK', 'Memeriksa kesehatan koneksi PostgreSQL dan telemetri parser AI', NOW() - INTERVAL '30 minutes')
) AS v(email, actor_name, actor_role, action_type, action_detail, created_at)
JOIN users u ON u.email = v.email
WHERE NOT EXISTS (SELECT 1 FROM user_activity_logs);

INSERT INTO ai_invocation_logs (feature_key, source, fallback_reason, latency_ms, created_at)
SELECT v.feature_key, v.source, v.fallback_reason, v.latency_ms, v.created_at
FROM (
  VALUES
    ('parse_transaction', 'RULE_FALLBACK', 'GROQ_API_KEY_EMPTY', 2, NOW() - INTERVAL '4 hours'),
    ('parse_transaction', 'RULE_FALLBACK', 'GROQ_API_KEY_EMPTY', 1, NOW() - INTERVAL '3 hours'),
    ('audit_narrative_pending', 'RULE_FALLBACK', 'GROQ_API_KEY_EMPTY', 2, NOW() - INTERVAL '22 hours'),
    ('audit_narrative_approved', 'RULE_FALLBACK', 'GROQ_API_KEY_EMPTY', 2, NOW() - INTERVAL '20 hours'),
    ('audit_narrative_approved', 'RULE_FALLBACK', 'GROQ_API_KEY_EMPTY', 1, NOW() - INTERVAL '6 hours')
) AS v(feature_key, source, fallback_reason, latency_ms, created_at)
WHERE NOT EXISTS (SELECT 1 FROM ai_invocation_logs);
