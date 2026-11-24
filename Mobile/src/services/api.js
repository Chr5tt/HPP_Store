import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { tr } from '../i18n/core';

// Backend yang SAMA dengan website: akun, produk, penjualan, dan notifikasi otomatis sinkron.
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000/api';
const TOKEN_KEY = 'hpp_token';

let memoryToken = null;
const listeners = new Set();
export const onAuthExpired = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const tokenStore = {
  async load() {
    try { memoryToken = await SecureStore.getItemAsync(TOKEN_KEY); } catch { memoryToken = null; }
    return memoryToken;
  },
  get: () => memoryToken,
  // remember=true: tersimpan aman di perangkat. false: hilang saat aplikasi ditutup.
  async set(token, remember = true) {
    memoryToken = token;
    try {
      if (remember) await SecureStore.setItemAsync(TOKEN_KEY, token);
      else await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch { /* abaikan */ }
  },
  async clear() {
    memoryToken = null;
    try { await SecureStore.deleteItemAsync(TOKEN_KEY); } catch { /* abaikan */ }
  },
};

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((cfg) => {
  if (memoryToken) cfg.headers.Authorization = `Bearer ${memoryToken}`;
  return cfg;
});

api.interceptors.response.use((r) => r, async (err) => {
  if (err.response?.status === 401 && memoryToken) {
    await tokenStore.clear();
    listeners.forEach((fn) => fn());
  }
  return Promise.reject(err);
});

export function errorMessage(err) {
  const e = err?.response?.data?.error;
  if (!e) return tr(err?.code === 'ERR_NETWORK' || err?.code === 'ECONNABORTED' ? 'Tidak dapat terhubung ke server. Pastikan backend berjalan.' : (err?.message || 'Terjadi kesalahan.'));
  const details = e.details ? Object.values(e.details).map((m) => tr(m)).join(' ') : '';
  return details || tr(e.message);
}

const data = (p) => p.then((r) => r.data.data);
const full = (p) => p.then((r) => r.data);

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
  updateStore: (b) => data(api.put('/store', b)),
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
export const reportApi = { summary: (months) => data(api.get('/reports/summary', { params: { months } })) };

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
