function normalizeApiBaseUrl(raw) {
  const cleaned = String(raw || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '/api';
  if (/^https?:\/\//i.test(cleaned) && !cleaned.endsWith('/api')) {
    return `${cleaned}/api`;
  }
  return cleaned;
}

const BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
const TOKEN_STORAGE_KEY = 'siagakur_auth_token';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Abaikan bila storage dibatasi browser
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Permintaan gagal (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

export function getHealth() {
  return apiRequest('/health');
}

export function getPublicStats() {
  return apiRequest('/public/stats');
}

export function loginAccount(payload) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerAccount(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser() {
  return apiRequest('/auth/me');
}

export function getDemoAccounts() {
  return apiRequest('/auth/demo-accounts');
}

export function getUmkmProfiles({ all = false } = {}) {
  const qs = all ? '?all=true' : '';
  return apiRequest(`/umkm${qs}`);
}

export function createUmkmProfile(payload) {
  return apiRequest('/umkm', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getUmkmSummary(umkmId = 1, { plafon, tenor } = {}) {
  const params = new URLSearchParams();
  if (plafon) params.set('plafon', String(plafon));
  if (tenor) params.set('tenor', String(tenor));
  const qs = params.toString();
  return apiRequest(`/umkm/${umkmId}/summary${qs ? `?${qs}` : ''}`);
}

export function updateUmkmSettings(umkmId, payload) {
  return apiRequest(`/umkm/${umkmId}/settings`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function getTransactions({ umkmId = 1, flagged } = {}) {
  const params = new URLSearchParams({ umkm_id: String(umkmId) });
  if (flagged !== undefined) params.set('flagged', String(flagged));
  return apiRequest(`/transactions?${params.toString()}`);
}

export function parseTransaction(rawText) {
  return apiRequest('/transactions/parse', {
    method: 'POST',
    body: JSON.stringify({ raw_text: rawText }),
  });
}

export function createTransaction(payload) {
  return apiRequest('/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTransaction(id, payload) {
  return apiRequest(`/transactions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function runAgentAudit({ umkmId = 1, requestedPlafon, requestedTenor } = {}) {
  return apiRequest('/agent/audit', {
    method: 'POST',
    body: JSON.stringify({
      umkm_id: umkmId,
      requested_plafon: requestedPlafon,
      requested_tenor: requestedTenor,
    }),
  });
}

export function getProposals(umkmId = 1) {
  return apiRequest(`/agent/proposals?umkm_id=${umkmId}`);
}

export function approveProposal(proposalId, { requestedPlafon, requestedTenor } = {}) {
  return apiRequest(`/agent/approve/${proposalId}`, {
    method: 'POST',
    body: JSON.stringify({
      requested_plafon: requestedPlafon,
      requested_tenor: requestedTenor,
    }),
  });
}

export function getPembinaAggregate() {
  return apiRequest('/pembina/aggregate');
}

export function getPembinaPriorities({ district = '', grade = '' } = {}) {
  const params = new URLSearchParams();
  if (district && district !== 'ALL') params.set('district', district);
  if (grade && grade !== 'ALL') params.set('grade', grade);
  const qs = params.toString();
  return apiRequest(`/pembina/priorities${qs ? `?${qs}` : ''}`);
}

export function getPembinaActivities() {
  return apiRequest('/pembina/activities');
}

export function getBankSubmissions() {
  return apiRequest('/bank/submissions');
}

export function reviewBankSubmission(umkmId, payload) {
  return apiRequest(`/bank/submissions/${umkmId}/review`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function getAdminUsers() {
  return apiRequest('/admin/users');
}

export function updateAdminUserRole(userId, role) {
  return apiRequest(`/admin/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function getAdminSystemMetrics() {
  return apiRequest('/admin/system');
}

export function getAssistantMessages(umkmId) {
  return apiRequest(`/agent/assistant/messages?umkm_id=${encodeURIComponent(umkmId)}`);
}

export function askAssistant(payload) {
  return apiRequest('/agent/assistant/ask', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function clearAssistantMessages(umkmId) {
  return apiRequest(`/agent/assistant/messages?umkm_id=${encodeURIComponent(umkmId)}`, {
    method: 'DELETE',
  });
}
