import { getLang, locale, tr } from '../i18n/core';

// Pemisah ribuan ditulis manual supaya tidak bergantung pada Intl di perangkat.
const group = (n) => {
  const sep = getLang() === 'en' ? ',' : '.';
  return String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
};
const signed = (n, body) => (Number(n) < 0 && Math.round(Number(n)) !== 0 ? `-${body}` : body);

export const rupiah = (n) => signed(n, `Rp ${group(n)}`);
export const num = (n) => signed(n, group(n));

const decimal = (x) => (getLang() === 'en' ? String(x) : String(x).replace('.', ','));
export const percent = (n) => (n === null || n === undefined ? '-' : `${decimal(n)}%`);

const pad = (x) => String(x).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const MONTHS = { id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
const DAYS = { id: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const L = () => (getLang() === 'en' ? 'en' : 'id');

export const monthShort = (d) => MONTHS[L()][d.getMonth()];
export const weekdayShort = (d) => DAYS[L()][d.getDay()];
const dm = (d) => `${d.getDate()} ${monthShort(d)}`;

export const dateOnly = (v) => (v ? `${dm(new Date(v))} ${new Date(v).getFullYear()}` : '-');
export const dateTime = (v) => (v ? `${dateOnly(v)}, ${hhmm(new Date(v))}` : '-');
export const shortDateTime = (v) => (v ? `${dm(new Date(v))} ${hhmm(new Date(v))}` : '-');

/** "Hari ini, 14:32" / "Kemarin, 16:20" / "14 Nov, 09:00" */
export const dayLabel = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86_400_000);
  const day = diff === 0 ? tr('Hari ini') : diff === 1 ? tr('Kemarin') : dm(d);
  return `${day}, ${hhmm(d)}`;
};

/** Format "YYYY-MM-DDTHH:mm" waktu lokal, dipakai untuk input tanggal penjualan. */
export const toLocalInput = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const compactRupiah = (n) => {
  const v = Math.round(Number(n) || 0);
  const en = getLang() === 'en';
  const trim = (x) => decimal(Math.round(x * 10) / 10);
  const abs = Math.abs(v);
  if (abs >= 1e9) return `${trim(v / 1e9)}${en ? 'B' : 'M'}`;
  if (abs >= 1e6) return `${trim(v / 1e6)}${en ? 'M' : 'jt'}`;
  if (abs >= 1e3) return `${trim(v / 1e3)}${en ? 'k' : 'rb'}`;
  return String(v);
};

export { locale };
