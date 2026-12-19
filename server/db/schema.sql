-- SiagaKur Database Schema & Deterministic KUR Stored Functions (Multi-Role Ecosystem)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'UMKM_OWNER'
    CHECK (role IN ('UMKM_OWNER', 'PEMBINA_UMKM', 'BANK_ANALYST', 'SUPER_ADMIN')),
  organization_name VARCHAR(150),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS umkm_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  business_name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(120) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  district VARCHAR(80) NOT NULL DEFAULT 'Coblong',
  address VARCHAR(250) NOT NULL DEFAULT '',
  phone VARCHAR(30) NOT NULL DEFAULT '',
  taxpayer_type VARCHAR(25) NOT NULL DEFAULT 'ORANG_PRIBADI'
    CHECK (taxpayer_type IN ('ORANG_PRIBADI', 'BADAN_USAHA')),
  has_nib BOOLEAN NOT NULL DEFAULT FALSE,
  has_pirt BOOLEAN NOT NULL DEFAULT FALSE,
  has_halal BOOLEAN NOT NULL DEFAULT FALSE,
  bank_consent BOOLEAN NOT NULL DEFAULT FALSE,
  target_plafon NUMERIC(15, 2) NOT NULL CHECK (target_plafon > 0),
  target_tenor INTEGER NOT NULL CHECK (target_tenor BETWEEN 6 AND 60),
  annual_interest_rate NUMERIC(5, 2) NOT NULL DEFAULT 6.00 CHECK (annual_interest_rate >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS district VARCHAR(80) NOT NULL DEFAULT 'Coblong';
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS address VARCHAR(250) NOT NULL DEFAULT '';
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(30) NOT NULL DEFAULT '';
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS taxpayer_type VARCHAR(25) NOT NULL DEFAULT 'ORANG_PRIBADI';
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS has_nib BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS has_pirt BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS has_halal BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE umkm_profiles ADD COLUMN IF NOT EXISTS bank_consent BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  umkm_id INTEGER NOT NULL REFERENCES umkm_profiles(id) ON DELETE CASCADE,
  raw_text TEXT NOT NULL,
  tx_type VARCHAR(20) NOT NULL CHECK (tx_type IN ('INCOME', 'EXPENSE', 'PRIVE')),
  category VARCHAR(80) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  tx_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  flag_reason TEXT,
  parse_source VARCHAR(20) NOT NULL DEFAULT 'RULE_FALLBACK' CHECK (parse_source IN ('GROQ', 'RULE_FALLBACK')),
  reviewed_by_human BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kur_audit_proposals (
  id SERIAL PRIMARY KEY,
  umkm_id INTEGER NOT NULL REFERENCES umkm_profiles(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING_HUMAN' CHECK (status IN ('PENDING_HUMAN', 'APPROVED', 'REJECTED')),
  requested_plafon NUMERIC(15, 2) NOT NULL CHECK (requested_plafon > 0),
  requested_tenor INTEGER NOT NULL CHECK (requested_tenor BETWEEN 6 AND 60),
  readiness_score INTEGER NOT NULL CHECK (readiness_score BETWEEN 0 AND 100),
  dsr_percent NUMERIC(6, 2) NOT NULL,
  monthly_installment NUMERIC(15, 2) NOT NULL,
  monthly_net_profit NUMERIC(15, 2) NOT NULL,
  total_income NUMERIC(15, 2) NOT NULL,
  total_expense NUMERIC(15, 2) NOT NULL,
  total_prive NUMERIC(15, 2) NOT NULL,
  prive_ratio_percent NUMERIC(6, 2) NOT NULL,
  recommended_plafon NUMERIC(15, 2) NOT NULL,
  recommended_tenor INTEGER NOT NULL,
  flagged_count INTEGER NOT NULL DEFAULT 0,
  ai_narrative TEXT NOT NULL,
  narrative_source VARCHAR(20) NOT NULL CHECK (narrative_source IN ('GROQ', 'RULE_FALLBACK')),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_audit_logs (
  id SERIAL PRIMARY KEY,
  proposal_id INTEGER NOT NULL REFERENCES kur_audit_proposals(id) ON DELETE CASCADE,
  step_name VARCHAR(80) NOT NULL,
  step_status VARCHAR(20) NOT NULL CHECK (step_status IN ('STARTED', 'COMPLETED', 'FALLBACK', 'WAITING_HUMAN', 'FAILED')),
  source VARCHAR(20) NOT NULL CHECK (source IN ('SQL', 'GROQ', 'RULE_FALLBACK', 'HUMAN', 'SYSTEM')),
  latency_ms INTEGER NOT NULL DEFAULT 0,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bank_reviews (
  id SERIAL PRIMARY KEY,
  umkm_id INTEGER NOT NULL UNIQUE REFERENCES umkm_profiles(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'MENUNGGU_REVIEW'
    CHECK (status IN ('MENUNGGU_REVIEW', 'DISETUJUI_BANK', 'PERLU_REVISI', 'DITOLAK_BANK')),
  reviewed_plafon NUMERIC(15, 2),
  reviewed_tenor INTEGER,
  reviewer_note TEXT,
  reviewed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_activity_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_name VARCHAR(140) NOT NULL,
  actor_role VARCHAR(30) NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  action_detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_invocation_logs (
  id SERIAL PRIMARY KEY,
  feature_key VARCHAR(60) NOT NULL,
  source VARCHAR(20) NOT NULL CHECK (source IN ('GROQ', 'RULE_FALLBACK')),
  fallback_reason VARCHAR(80),
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_error_logs (
  id SERIAL PRIMARY KEY,
  route_path VARCHAR(200) NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 500,
  error_message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant_messages (
  id SERIAL PRIMARY KEY,
  umkm_id INTEGER NOT NULL REFERENCES umkm_profiles(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'USER' CHECK (source IN ('USER', 'GROQ', 'RULE_FALLBACK')),
  suggested_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_umkm
  ON assistant_messages (umkm_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_umkm_profiles_user
  ON umkm_profiles (user_id);

CREATE INDEX IF NOT EXISTS idx_umkm_profiles_district
  ON umkm_profiles (district);

CREATE INDEX IF NOT EXISTS idx_transactions_umkm_date
  ON transactions (umkm_id, tx_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_flagged
  ON transactions (umkm_id, is_flagged, reviewed_by_human);

CREATE INDEX IF NOT EXISTS idx_proposals_umkm_created
  ON kur_audit_proposals (umkm_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_proposal
  ON agent_audit_logs (proposal_id, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created
  ON user_activity_logs (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_ai_logs_created
  ON ai_invocation_logs (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_error_logs_created
  ON system_error_logs (created_at DESC, id DESC);

-- Hitung angsuran bulanan KUR dengan rumus anuitas efektif (default 6% p.a.)
CREATE OR REPLACE FUNCTION fn_calculate_kur_installment(
  p_plafon NUMERIC,
  p_tenor_months INTEGER,
  p_annual_rate NUMERIC DEFAULT 6.0
)
RETURNS NUMERIC(15, 2)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_monthly_rate NUMERIC;
  v_factor NUMERIC;
BEGIN
  IF p_plafon IS NULL OR p_plafon <= 0 OR p_tenor_months IS NULL OR p_tenor_months <= 0 THEN
    RETURN 0;
  END IF;

  IF p_annual_rate IS NULL OR p_annual_rate <= 0 THEN
    RETURN ROUND(p_plafon / p_tenor_months, 2);
  END IF;

  v_monthly_rate := (p_annual_rate / 100.0) / 12.0;
  v_factor := POWER(1 + v_monthly_rate, p_tenor_months);

  RETURN ROUND(p_plafon * (v_monthly_rate * v_factor) / (v_factor - 1), 2);
END;
$$;

DROP FUNCTION IF EXISTS fn_evaluate_kur_readiness(INTEGER, NUMERIC, INTEGER);

-- Evaluasi kesiapan KUR, rincian sub-skor, dan estimasi PPh Final UMKM (PP 55/2022) secara deterministik
CREATE OR REPLACE FUNCTION fn_evaluate_kur_readiness(
  p_umkm_id INTEGER,
  p_plafon NUMERIC DEFAULT NULL,
  p_tenor INTEGER DEFAULT NULL
)
RETURNS TABLE (
  umkm_id INTEGER,
  requested_plafon NUMERIC(15, 2),
  requested_tenor INTEGER,
  annual_interest_rate NUMERIC(5, 2),
  months_recorded INTEGER,
  total_transactions INTEGER,
  total_income NUMERIC(15, 2),
  total_expense NUMERIC(15, 2),
  total_prive NUMERIC(15, 2),
  net_profit NUMERIC(15, 2),
  monthly_income NUMERIC(15, 2),
  monthly_expense NUMERIC(15, 2),
  monthly_net_profit NUMERIC(15, 2),
  profit_margin_percent NUMERIC(6, 2),
  prive_ratio_percent NUMERIC(6, 2),
  unreviewed_flagged_count INTEGER,
  monthly_installment NUMERIC(15, 2),
  dsr_percent NUMERIC(6, 2),
  score_dsr INTEGER,
  score_margin INTEGER,
  score_consistency INTEGER,
  score_governance INTEGER,
  readiness_score INTEGER,
  readiness_grade VARCHAR(30),
  recommended_plafon NUMERIC(15, 2),
  recommended_tenor INTEGER,
  current_year_income NUMERIC(15, 2),
  tax_exempt_threshold NUMERIC(15, 2),
  taxable_income NUMERIC(15, 2),
  estimated_pph_final NUMERIC(15, 2),
  legal_completeness_count INTEGER
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_profile umkm_profiles%ROWTYPE;
  v_plafon NUMERIC(15, 2);
  v_tenor INTEGER;
  v_rate NUMERIC(5, 2);
  v_months INTEGER;
  v_tx_count INTEGER;
  v_income NUMERIC(15, 2);
  v_expense NUMERIC(15, 2);
  v_prive NUMERIC(15, 2);
  v_year_income NUMERIC(15, 2);
  v_net_profit NUMERIC(15, 2);
  v_m_income NUMERIC(15, 2);
  v_m_expense NUMERIC(15, 2);
  v_m_net_profit NUMERIC(15, 2);
  v_margin_pct NUMERIC(6, 2);
  v_prive_pct NUMERIC(6, 2);
  v_flagged_count INTEGER;
  v_installment NUMERIC(15, 2);
  v_dsr NUMERIC(6, 2);
  v_score_dsr INTEGER;
  v_score_margin INTEGER;
  v_score_consistency INTEGER;
  v_score_governance INTEGER;
  v_total_score INTEGER;
  v_grade VARCHAR(30);
  v_safe_installment NUMERIC(15, 2);
  v_rec_tenor INTEGER;
  v_candidate_tenor INTEGER;
  v_monthly_rate NUMERIC;
  v_raw_max_plafon NUMERIC;
  v_rec_plafon NUMERIC(15, 2);
  v_tax_threshold NUMERIC(15, 2);
  v_taxable NUMERIC(15, 2);
  v_pph_final NUMERIC(15, 2);
  v_legal_count INTEGER;
BEGIN
  SELECT * INTO v_profile FROM umkm_profiles WHERE id = p_umkm_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'UMKM profile % not found', p_umkm_id USING ERRCODE = 'P0002';
  END IF;

  v_plafon := COALESCE(p_plafon, v_profile.target_plafon);
  v_tenor := COALESCE(p_tenor, v_profile.target_tenor);
  v_rate := v_profile.annual_interest_rate;

  SELECT
    GREATEST(1, COUNT(DISTINCT DATE_TRUNC('month', t.tx_date)))::INTEGER,
    COUNT(*)::INTEGER,
    COALESCE(SUM(CASE WHEN t.tx_type = 'INCOME' THEN t.amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN t.tx_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN t.tx_type = 'PRIVE' THEN t.amount ELSE 0 END), 0),
    COUNT(*) FILTER (WHERE t.is_flagged = TRUE AND t.reviewed_by_human = FALSE)::INTEGER,
    COALESCE(
      SUM(
        CASE
          WHEN t.tx_type = 'INCOME' AND EXTRACT(YEAR FROM t.tx_date) = EXTRACT(YEAR FROM CURRENT_DATE)
          THEN t.amount
          ELSE 0
        END
      ),
      0
    )
  INTO
    v_months,
    v_tx_count,
    v_income,
    v_expense,
    v_prive,
    v_flagged_count,
    v_year_income
  FROM transactions t
  WHERE t.umkm_id = p_umkm_id;

  IF v_year_income = 0 AND v_income > 0 THEN
    v_year_income := v_income;
  END IF;

  v_net_profit := v_income - v_expense;
  v_m_income := ROUND(v_income / v_months, 2);
  v_m_expense := ROUND(v_expense / v_months, 2);
  v_m_net_profit := ROUND(v_net_profit / v_months, 2);

  IF v_income > 0 THEN
    v_margin_pct := ROUND((v_net_profit / v_income) * 100.0, 2);
    v_prive_pct := ROUND((v_prive / v_income) * 100.0, 2);
  ELSE
    v_margin_pct := 0.00;
    v_prive_pct := 0.00;
  END IF;

  v_installment := fn_calculate_kur_installment(v_plafon, v_tenor, v_rate);

  IF v_m_net_profit <= 0 THEN
    v_dsr := 100.00;
  ELSE
    v_dsr := ROUND(LEAST(999.99, (v_installment / v_m_net_profit) * 100.0), 2);
  END IF;

  -- Komponen 1: DSR (maks 35)
  IF v_m_net_profit <= 0 THEN
    v_score_dsr := 0;
  ELSIF v_dsr <= 25 THEN
    v_score_dsr := 35;
  ELSIF v_dsr <= 35 THEN
    v_score_dsr := 28;
  ELSIF v_dsr <= 45 THEN
    v_score_dsr := 18;
  ELSIF v_dsr <= 60 THEN
    v_score_dsr := 8;
  ELSE
    v_score_dsr := 0;
  END IF;

  -- Komponen 2: Margin Laba Usaha (maks 20)
  IF v_margin_pct >= 30 THEN
    v_score_margin := 20;
  ELSIF v_margin_pct >= 20 THEN
    v_score_margin := 15;
  ELSIF v_margin_pct >= 10 THEN
    v_score_margin := 10;
  ELSIF v_margin_pct > 0 THEN
    v_score_margin := 5;
  ELSE
    v_score_margin := 0;
  END IF;

  -- Komponen 3: Konsistensi Pencatatan (maks 20)
  IF v_months >= 3 AND v_tx_count >= 10 THEN
    v_score_consistency := 20;
  ELSIF v_months >= 2 AND v_tx_count >= 6 THEN
    v_score_consistency := 14;
  ELSIF v_tx_count >= 3 THEN
    v_score_consistency := 8;
  ELSE
    v_score_consistency := 2;
  END IF;

  -- Komponen 4: Kebersihan Pemisahan Dana & Flag (maks 25)
  v_score_governance := 25
    - LEAST(15, v_flagged_count * 5)
    - CASE
        WHEN v_prive_pct > 20 THEN 10
        WHEN v_prive_pct > 10 THEN 6
        WHEN v_prive_pct > 5 THEN 3
        ELSE 0
      END;
  v_score_governance := GREATEST(0, v_score_governance);

  v_total_score := LEAST(100, GREATEST(0, v_score_dsr + v_score_margin + v_score_consistency + v_score_governance));

  IF v_total_score >= 80 THEN
    v_grade := 'SANGAT_SIAP';
  ELSIF v_total_score >= 65 THEN
    v_grade := 'SIAP';
  ELSIF v_total_score >= 50 THEN
    v_grade := 'PERLU_PERBAIKAN';
  ELSE
    v_grade := 'BELUM_SIAP';
  END IF;

  -- Rekomendasi plafon & tenor aman dengan target DSR <= 35%
  v_safe_installment := GREATEST(0, v_m_net_profit * 0.35);
  v_rec_tenor := 60;

  IF v_dsr <= 35 THEN
    v_rec_tenor := v_tenor;
  ELSE
    FOREACH v_candidate_tenor IN ARRAY ARRAY[12, 18, 24, 36, 48, 60]
    LOOP
      IF fn_calculate_kur_installment(v_plafon, v_candidate_tenor, v_rate) <= v_safe_installment THEN
        v_rec_tenor := v_candidate_tenor;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  IF v_safe_installment <= 0 THEN
    v_rec_plafon := 0;
  ELSIF v_rate <= 0 THEN
    v_raw_max_plafon := v_safe_installment * v_rec_tenor;
    v_rec_plafon := LEAST(500000000, FLOOR(v_raw_max_plafon / 1000000.0) * 1000000);
  ELSE
    v_monthly_rate := (v_rate / 100.0) / 12.0;
    v_raw_max_plafon := v_safe_installment * (POWER(1 + v_monthly_rate, v_rec_tenor) - 1)
      / (v_monthly_rate * POWER(1 + v_monthly_rate, v_rec_tenor));
    v_rec_plafon := LEAST(500000000, FLOOR(v_raw_max_plafon / 1000000.0) * 1000000);
  END IF;

  -- Estimasi PPh Final UMKM 0,5% (PP 55/2022: WP Orang Pribadi bebas pajak s.d. Rp 500 juta/tahun)
  IF v_profile.taxpayer_type = 'ORANG_PRIBADI' THEN
    v_tax_threshold := 500000000;
    v_taxable := GREATEST(0, LEAST(4800000000, v_year_income) - v_tax_threshold);
  ELSE
    v_tax_threshold := 0;
    v_taxable := LEAST(4800000000, v_year_income);
  END IF;
  v_pph_final := ROUND(v_taxable * 0.005, 2);

  v_legal_count :=
    (CASE WHEN v_profile.has_nib THEN 1 ELSE 0 END) +
    (CASE WHEN v_profile.has_pirt THEN 1 ELSE 0 END) +
    (CASE WHEN v_profile.has_halal THEN 1 ELSE 0 END);

  RETURN QUERY SELECT
    p_umkm_id,
    v_plafon,
    v_tenor,
    v_rate,
    v_months,
    v_tx_count,
    v_income,
    v_expense,
    v_prive,
    v_net_profit,
    v_m_income,
    v_m_expense,
    v_m_net_profit,
    v_margin_pct,
    v_prive_pct,
    v_flagged_count,
    v_installment,
    v_dsr,
    v_score_dsr,
    v_score_margin,
    v_score_consistency,
    v_score_governance,
    v_total_score,
    v_grade,
    v_rec_plafon,
    v_rec_tenor,
    v_year_income,
    v_tax_threshold,
    v_taxable,
    v_pph_final,
    v_legal_count;
END;
$$;

-- Agregasi kelayakan ekosistem untuk Portal Pembina UMKM & statistik publik (tanpa membocorkan transaksi individu)
CREATE OR REPLACE FUNCTION fn_pembina_aggregate_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_total_umkm INTEGER;
  v_avg_score INTEGER;
  v_ready_count INTEGER;
  v_ready_pct INTEGER;
  v_approved_dossiers INTEGER;
  v_consented_bank INTEGER;
  v_by_district JSONB;
  v_monthly_active JSONB;
BEGIN
  WITH evals AS (
    SELECT
      p.id,
      p.district,
      (SELECT e.readiness_score FROM fn_evaluate_kur_readiness(p.id) e) AS score
    FROM umkm_profiles p
  )
  SELECT
    COUNT(*)::INTEGER,
    COALESCE(ROUND(AVG(score))::INTEGER, 0),
    COUNT(*) FILTER (WHERE score >= 65)::INTEGER
  INTO
    v_total_umkm,
    v_avg_score,
    v_ready_count
  FROM evals;

  IF v_total_umkm > 0 THEN
    v_ready_pct := ROUND((v_ready_count::NUMERIC / v_total_umkm::NUMERIC) * 100)::INTEGER;
  ELSE
    v_ready_pct := 0;
  END IF;

  SELECT COUNT(DISTINCT umkm_id)::INTEGER
  INTO v_approved_dossiers
  FROM kur_audit_proposals
  WHERE status = 'APPROVED';

  SELECT COUNT(*)::INTEGER
  INTO v_consented_bank
  FROM umkm_profiles
  WHERE bank_consent = TRUE;

  WITH evals AS (
    SELECT
      p.id,
      p.district,
      (SELECT e.readiness_score FROM fn_evaluate_kur_readiness(p.id) e) AS score
    FROM umkm_profiles p
  ),
  grouped AS (
    SELECT
      district,
      COUNT(*)::INTEGER AS umkm_count,
      COALESCE(ROUND(AVG(score))::INTEGER, 0) AS avg_score,
      COUNT(*) FILTER (WHERE score >= 65)::INTEGER AS ready_count
    FROM evals
    GROUP BY district
    ORDER BY avg_score DESC, district ASC
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(grouped)), '[]'::jsonb)
  INTO v_by_district
  FROM grouped;

  WITH months AS (
    SELECT
      TO_CHAR(DATE_TRUNC('month', tx_date), 'YYYY-MM') AS month_key,
      TO_CHAR(DATE_TRUNC('month', tx_date), 'Mon YYYY') AS month_label,
      DATE_TRUNC('month', tx_date) AS month_start,
      COUNT(DISTINCT umkm_id)::INTEGER AS active_umkm_count,
      COUNT(*)::INTEGER AS tx_count,
      COALESCE(SUM(CASE WHEN tx_type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income
    FROM transactions
    GROUP BY DATE_TRUNC('month', tx_date)
    ORDER BY month_start DESC
    LIMIT 6
  ),
  ordered AS (
    SELECT month_key, month_label, active_umkm_count, tx_count, total_income
    FROM months
    ORDER BY month_start ASC
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(ordered)), '[]'::jsonb)
  INTO v_monthly_active
  FROM ordered;

  RETURN jsonb_build_object(
    'total_umkm', v_total_umkm,
    'avg_score', v_avg_score,
    'ready_count', v_ready_count,
    'ready_percent', v_ready_pct,
    'approved_dossier_count', v_approved_dossiers,
    'consented_bank_count', v_consented_bank,
    'by_district', v_by_district,
    'monthly_active', v_monthly_active
  );
END;
$$;
