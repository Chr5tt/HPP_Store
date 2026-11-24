import axios from 'axios';
import { tr } from '../i18n/core';

const TOKEN_KEY = 'hpp_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY),
  // remember=true: bertahan setelah browser ditutup. false: hanya selama tab terbuka.
  set: (t, remember = true) => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, t);
  },
  clear: () => { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); },
};

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api' });

api.interceptors.request.use((cfg) => {
  const token = tokenStore.get();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Sesi habis atau dicabut: bersihkan token dan beri tahu AuthContext.
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && tokenStore.get()) {
    tokenStore.clear();
    window.dispatchEvent(new Event('auth:expired'));
  }
  return Promise.reject(err);
});

/** Ubah error Axios menjadi teks yang bisa ditampilkan ke pengguna. */
export function errorMessage(err) {
  const e = err?.response?.data?.error;
  if (!e) return tr(err?.code === 'ERR_NETWORK' ? 'Tidak dapat terhubung ke server. Pastikan backend berjalan.' : (err?.message || 'Terjadi kesalahan.'));
  const details = e.details ? Object.values(e.details).map((m) => tr(m)).join(' ') : '';
  return details || tr(e.message);
}

const data = (p) => p.then((r) => r.data.data);
const full = (p) => p.then((r) => r.data); // data + meta

export const publicApi = { config: () => data(api.get('/public/config')) };

export const authApi = {
  login: (b) => data(api.post('/auth/login', b)),
  register: (b) => data(api.post('/auth/register', b)),
  logout: () => data(api.post('/auth/logout')),
  me: () => data(api.get('/auth/me')),
  changePassword: (b) => data(api.post('/auth/change-password', b)),
};

export const profileApi = {
  update: (b) => data(api.put('/profile', b)),
  getStore: () => data(api.get('/store')),
  updateStore: (b) => data(api.put('/store', b)),
  getSettings: () => data(api.get('/settings')),
  updateSettings: (b) => data(api.put('/settings', b)),
};

export const categoryApi = { list: () => data(api.get('/categories')) };

export const productApi = {
  list: (params) => full(api.get('/products', { params })),
  get: (id) => data(api.get(`/products/${id}`)),
  create: (b) => data(api.post('/products', b)),
  update: (id, b) => data(api.put(`/products/${id}`, b)),
  remove: (id) => data(api.delete(`/products/${id}`)),
  calculate: (b) => data(api.post('/hpp/calculate', b)),
};

export const saleApi = {
  create: (productId, b) => data(api.post(`/products/${productId}/sales`, b)),
  list: (params) => data(api.get('/sales', { params })),
};

export const dashboardApi = { get: () => data(api.get('/dashboard')) };

export const reportApi = {
  summary: (months) => data(api.get('/reports/summary', { params: { months } })),
  async download(format) {
    const res = await api.get('/reports/export', { params: { format }, responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-warungku.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export const notificationApi = {
  list: (params) => full(api.get('/notifications', { params })),
  readAll: () => data(api.post('/notifications/read-all')),
  read: (id) => data(api.post(`/notifications/${id}/read`)),
};

export const adminApi = {
  stats: () => data(api.get('/admin/stats')),
  overview: (params) => data(api.get('/admin/overview', { params })),
  users: (params) => data(api.get('/admin/users', { params })),
  user: (id) => data(api.get(`/admin/users/${id}`)),
  createUser: (b) => data(api.post('/admin/users', b)),
  updateUser: (id, b) => data(api.put(`/admin/users/${id}`, b)),
  resetPassword: (id) => data(api.post(`/admin/users/${id}/reset-password`)),
  createCategory: (b) => data(api.post('/admin/categories', b)),
  broadcast: (b) => data(api.post('/admin/notifications/broadcast', b)),
  products: (params) => data(api.get('/admin/products', { params })),
  auditLogs: (params) => data(api.get('/admin/audit-logs', { params })),
  updateAppSettings: (b) => data(api.put('/admin/app-settings', b)),
};
