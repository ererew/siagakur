-- SiagaKur Database Schema & Deterministic KUR Stored Functions

CREATE TABLE IF NOT EXISTS umkm_profiles (
  id SERIAL PRIMARY KEY,
  business_name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(120) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  target_plafon NUMERIC(15, 2) NOT NULL CHECK (target_plafon > 0),
  target_tenor INTEGER NOT NULL CHECK (target_tenor BETWEEN 6 AND 60),
  annual_interest_rate NUMERIC(5, 2) NOT NULL DEFAULT 6.00 CHECK (annual_interest_rate >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE INDEX IF NOT EXISTS idx_transactions_umkm_date
  ON transactions (umkm_id, tx_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_flagged
  ON transactions (umkm_id, is_flagged, reviewed_by_human);

CREATE INDEX IF NOT EXISTS idx_proposals_umkm_created
  ON kur_audit_proposals (umkm_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_proposal
  ON agent_audit_logs (proposal_id, created_at ASC, id ASC);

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

-- Evaluasi kesiapan KUR deterministik dari tabel transaksi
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
  readiness_score INTEGER,
  readiness_grade VARCHAR(30),
  recommended_plafon NUMERIC(15, 2),
  recommended_tenor INTEGER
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
    COUNT(*) FILTER (WHERE t.is_flagged = TRUE AND t.reviewed_by_human = FALSE)::INTEGER
  INTO
    v_months,
    v_tx_count,
    v_income,
    v_expense,
    v_prive,
    v_flagged_count
  FROM transactions t
  WHERE t.umkm_id = p_umkm_id;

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
    v_total_score,
    v_grade,
    v_rec_plafon,
    v_rec_tenor;
END;
$$;
