import { getLang, locale, tr } from '../i18n/core';

export const rupiah = (n) => `Rp ${new Intl.NumberFormat(locale()).format(Math.round(Number(n) || 0))}`;

/** Angka biasa dengan pemisah ribuan sesuai bahasa. */
export const num = (n) => new Intl.NumberFormat(locale()).format(Number(n) || 0);

export const dateTime = (v) => (v ? new Date(v).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }) : '-');

const decimal = (x) => (getLang() === 'en' ? String(x) : String(x).replace('.', ','));
export const percent = (n) => (n === null || n === undefined ? '-' : `${decimal(n)}%`);

/** Nilai untuk <input type="datetime-local"> dalam waktu lokal. */
export const toLocalInput = (d = new Date()) => {
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const pad = (x) => String(x).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const dateOnly = (v) => (v ? new Date(v).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

/** "15 Nov 14:32" */
export const shortDateTime = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return `${d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })} ${hhmm(d)}`;
};

/** "Hari ini, 14:32" / "Kemarin, 16:20" / "14 Nov, 09:00" */
export const dayLabel = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86_400_000);
  const day = diff === 0 ? tr('Hari ini') : diff === 1 ? tr('Kemarin') : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  return `${day}, ${hhmm(d)}`;
};

/** Nama hari singkat (Sen / Mon) dan nama bulan singkat (Agu / Aug) sesuai bahasa. */
export const weekdayShort = (d) => d.toLocaleDateString(locale(), { weekday: 'short' });
export const monthShort = (d) => d.toLocaleDateString(locale(), { month: 'short' });

/** Angka ringkas untuk label diagram: 805000 -> "805rb" / "805k", 1250000 -> "1,3jt" / "1.3M". */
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
