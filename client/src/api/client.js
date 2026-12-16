const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export function getHealth() {
  return apiRequest('/health');
}

export function getUmkmProfiles() {
  return apiRequest('/umkm');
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
