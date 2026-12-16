-- Seed data demo untuk SiagaKur (1 UMKM lengkap dengan transaksi usaha & prive/anomali)

INSERT INTO umkm_profiles (
  business_name,
  owner_name,
  sector,
  target_plafon,
  target_tenor,
  annual_interest_rate
)
SELECT
  'Dapur Katering Ibu Sari',
  'Ibu Sari Wulandari',
  'Kuliner & Katering Rumahan',
  25000000,
  24,
  6.00
WHERE NOT EXISTS (SELECT 1 FROM umkm_profiles);

INSERT INTO transactions (
  umkm_id,
  raw_text,
  tx_type,
  category,
  amount,
  tx_date,
  is_flagged,
  flag_reason,
  parse_source,
  reviewed_by_human
)
SELECT
  p.id,
  v.raw_text,
  v.tx_type,
  v.category,
  v.amount,
  v.tx_date,
  v.is_flagged,
  v.flag_reason,
  'RULE_FALLBACK',
  v.reviewed_by_human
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
