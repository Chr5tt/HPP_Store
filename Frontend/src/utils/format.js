export const rupiah = (n) => `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0))}`;

export const dateTime = (v) => (v ? new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

export const percent = (n) => (n === null || n === undefined ? '-' : `${n}%`);

/** Nilai untuk <input type="datetime-local"> dalam waktu lokal. */
export const toLocalInput = (d = new Date()) => {
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
