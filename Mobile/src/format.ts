import { store } from './store';
import { t } from './i18n';

const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
export const rp = (n: number) => 'Rp ' + nf.format(Math.round(Number(n) || 0)).replace(/\u00a0/g, '');
export const pct = (n: number) => (Number.isInteger(n) ? String(n) : String(n).replace('.', ',')) + '%';
export const num = (s: string | number) => {
  const v = Number(String(s ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(v) ? v : 0;
};
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MONTHS_LONG_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const en = () => store.lang() === 'en';
export const monthShort = (m: number) => (en() ? MONTHS_EN : MONTHS_ID)[m];
export const monthLong = (m: number) => (en() ? MONTHS_LONG_EN : MONTHS_LONG_ID)[m];
export const dayLong = (d: number) => (en() ? DAYS_EN : DAYS_ID)[d];
export const dayShort = (d: number) => dayLong(d).slice(0, 3);
const p2 = (n: number) => String(n).padStart(2, '0');

/** "13 Des, 21:43" dalam waktu setempat. */
export function date(iso?: string | null) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  return `${d.getDate()} ${monthShort(d.getMonth())}, ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
export const dateTimeLong = (d: Date) => `${d.getDate()} ${monthLong(d.getMonth())} ${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const tz = () => -new Date().getTimezoneOffset(); // menit dari UTC, sama dengan versi Android
export const tzName = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta'; } catch { return 'Asia/Jakarta'; }
};
/** Perubahan persen; null = tidak ada pembanding (baru). */
export function change(cur: number, prev: number): number | null {
  if (!prev) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) * 1000) / prev) / 10;
}
export const initials = (name: string) =>
  (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
export { p2 };
export const L = t;
