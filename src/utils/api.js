const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  health: () => request('/health'),
  getNotes: () => request('/notes'),
  createNote: (note) => request('/notes', { method: 'POST', body: JSON.stringify(note) }),
  updateNote: (id, updates) => request(`/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteNote: (id) => request(`/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  syncAll: (notes, folders) =>
    request('/notes/sync', { method: 'POST', body: JSON.stringify({ notes, folders }) }),
  getFolders: () => request('/folders'),
  createFolder: (folder) => request('/folders', { method: 'POST', body: JSON.stringify(folder) }),
  deleteFolder: (id) => request(`/folders/${encodeURIComponent(id)}`, { method: 'DELETE' })
};
