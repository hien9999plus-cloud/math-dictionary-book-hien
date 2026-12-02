const json = async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Lỗi'); return d; };
const adminHeaders = () => ({ 'x-admin-key': sessionStorage.getItem('adminKey') || '' });

export const getTerms = (p = {}) => fetch('/api/terms?' + new URLSearchParams(p)).then(json);
export const getCategories = () => fetch('/api/categories').then(json);
export const getLetters = () => fetch('/api/letters').then(json);

export const uploadFiles = (files, mode, category = '') => {
  const fd = new FormData(); [...files].forEach((f) => fd.append('files', f)); fd.append('mode', mode);
  if (category) fd.append('category', category);   // trống = tự nhận theo tên file
  return fetch('/api/admin/upload', { method: 'POST', headers: adminHeaders(), body: fd }).then(json);
};
const send = (method, url, body) => fetch(url, { method, headers: { 'Content-Type': 'application/json', ...adminHeaders() }, body: body && JSON.stringify(body) }).then(json);
export const createTerm = (t) => send('POST', '/api/admin/terms', t);
export const updateTerm = (id, t) => send('PUT', `/api/admin/terms/${id}`, t);
export const deleteTerm = (id) => send('DELETE', `/api/admin/terms/${id}`);
