import { query } from '../lib/db.js';
import { AppError } from '../lib/errorHandler.js';

const VALID_TX_TYPES = new Set(['INCOME', 'EXPENSE', 'PRIVE']);
const VALID_PARSE_SOURCES = new Set(['GROQ', 'RULE_FALLBACK']);

export async function listTransactions({ umkmId = 1, onlyFlagged = false }) {
  const params = [umkmId];
  let sql = `
    SELECT id, umkm_id, raw_text, tx_type, category, amount, tx_date,
           is_flagged, flag_reason, parse_source, reviewed_by_human, created_at
    FROM transactions
    WHERE umkm_id = $1
  `;

  if (onlyFlagged) {
    sql += ' AND is_flagged = TRUE AND reviewed_by_human = FALSE';
  }

  sql += ' ORDER BY tx_date DESC, id DESC';

  const result = await query(sql, params);
  return result.rows;
}

export async function createTransaction({
  umkm_id = 1,
  raw_text,
  tx_type,
  category,
  amount,
  tx_date,
  is_flagged = false,
  flag_reason = null,
  parse_source = 'RULE_FALLBACK',
  reviewed_by_human = false,
}) {
  const normalizedType = String(tx_type || '').toUpperCase().trim();
  const normalizedSource = String(parse_source || 'RULE_FALLBACK').toUpperCase().trim();
  const numericAmount = Number(amount);

  if (!raw_text || !String(raw_text).trim()) {
    throw new AppError('raw_text wajib diisi.', 400);
  }
  if (!VALID_TX_TYPES.has(normalizedType)) {
    throw new AppError('tx_type harus INCOME, EXPENSE, atau PRIVE.', 400);
  }
  if (!category || !String(category).trim()) {
    throw new AppError('category wajib diisi.', 400);
  }
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new AppError('amount harus angka lebih dari 0.', 400);
  }
  if (!VALID_PARSE_SOURCES.has(normalizedSource)) {
    throw new AppError('parse_source harus GROQ atau RULE_FALLBACK.', 400);
  }

  const finalFlagged = Boolean(is_flagged || normalizedType === 'PRIVE');
  const dateValue = tx_date || new Date().toISOString().slice(0, 10);

  const result = await query(
    `INSERT INTO transactions (
       umkm_id, raw_text, tx_type, category, amount, tx_date,
       is_flagged, flag_reason, parse_source, reviewed_by_human
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      umkm_id,
      String(raw_text).trim(),
      normalizedType,
      String(category).trim().slice(0, 80),
      numericAmount,
      dateValue,
      finalFlagged,
      finalFlagged ? flag_reason || 'Perlu verifikasi pemilik usaha.' : null,
      normalizedSource,
      Boolean(reviewed_by_human),
    ]
  );

  return result.rows[0];
}

export async function reclassifyTransaction(id, updates = {}) {
  const existingRes = await query('SELECT * FROM transactions WHERE id = $1', [id]);
  if (existingRes.rows.length === 0) {
    throw new AppError(`Transaction ${id} not found`, 404);
  }

  const existing = existingRes.rows[0];
  const nextType = updates.tx_type
    ? String(updates.tx_type).toUpperCase().trim()
    : existing.tx_type;

  if (!VALID_TX_TYPES.has(nextType)) {
    throw new AppError('tx_type harus INCOME, EXPENSE, atau PRIVE.', 400);
  }

  const nextCategory = updates.category
    ? String(updates.category).trim().slice(0, 80)
    : existing.category;

  const nextReviewed =
    updates.reviewed_by_human !== undefined ? Boolean(updates.reviewed_by_human) : true;

  const nextFlagged =
    updates.is_flagged !== undefined ? Boolean(updates.is_flagged) : false;

  const nextFlagReason = nextFlagged
    ? updates.flag_reason ?? existing.flag_reason
    : null;

  const result = await query(
    `UPDATE transactions
     SET tx_type = $2,
         category = $3,
         is_flagged = $4,
         flag_reason = $5,
         reviewed_by_human = $6,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, nextType, nextCategory, nextFlagged, nextFlagReason, nextReviewed]
  );

  return result.rows[0];
}
