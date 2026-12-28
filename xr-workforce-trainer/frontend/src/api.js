async function req(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export const api = {
  createSession: (payload) => req('/api/session', { method: 'POST', body: JSON.stringify(payload) }),
  getSession: (id) => req(`/api/session/${encodeURIComponent(id)}`),
  submitRound: (id, payload) =>
    req(`/api/session/${encodeURIComponent(id)}/round`, { method: 'POST', body: JSON.stringify(payload) }),
  finishSession: (id) => req(`/api/session/${encodeURIComponent(id)}/finish`, { method: 'POST', body: '{}' }),
  getReport: (id) => req(`/api/report/${encodeURIComponent(id)}`),
  instructorOverview: () => req('/api/instructor/overview'),
  aiStatus: () => req('/api/ai-status'),
};
