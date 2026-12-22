import { store } from './store';
import { t } from './i18n';

export class ApiError extends Error {
  code: number;
  constructor(code: number, message: string) { super(message); this.code = code; }
}
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn; };

export const baseUrl = () => store.url();

async function request(method: string, path: string, body?: any): Promise<any> {
  const url = baseUrl() + path.replace(/^\//, '');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = store.token();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctrl.signal });
  } catch (e: any) {
    throw new ApiError(0, e?.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet atau alamat server.');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const message = json?.error?.message || (res.status === 404 ? 'Data tidak ditemukan.' : `Terjadi kesalahan (${res.status}).`);
    if (res.status === 401 && token && !path.includes('auth/login')) onUnauthorized?.();
    throw new ApiError(res.status, message);
  }
  return json && 'data' in json ? json.data : json;
}

export const api = {
  get: (p: string) => request('GET', p),
  post: (p: string, b: any = {}) => request('POST', p, b),
  put: (p: string, b: any = {}) => request('PUT', p, b),
  del: (p: string, b?: any) => request('DELETE', p, b),
};
export const errMsg = (e: any) => t(e?.message || 'Terjadi kesalahan.');

/** Unduh berkas (laporan) dengan token login. */
export async function download(path: string): Promise<ArrayBuffer> {
  const res = await fetch(baseUrl() + path.replace(/^\//, ''), { headers: { Authorization: `Bearer ${store.token()}` } });
  if (!res.ok) throw new ApiError(res.status, 'Gagal mengunduh laporan.');
  return res.arrayBuffer();
}
