'use strict';
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_ID_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const shifted = (tz, base = Date.now()) => new Date(base + tz * 3600_000);

/** Kunci bulan lokal "YYYY-MM" untuk offset zona waktu tz (jam). */
function currentMonthKey(tz) {
  const d = shifted(tz);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Daftar n bulan terakhir (terlama dulu), termasuk bulan berjalan. */
function lastMonths(tz, n) {
  const d = shifted(tz);
  let y = d.getUTCFullYear();
  let m = d.getUTCMonth();
  const out = [];
  for (let i = 0; i < n; i++) {
    out.unshift({
      key: `${y}-${String(m + 1).padStart(2, '0')}`,
      label: MONTHS_ID[m],
      label_long: `${MONTHS_ID_LONG[m]} ${y}`,
    });
    m -= 1;
    if (m < 0) { m = 11; y -= 1; }
  }
  return out;
}

/** Awal bulan lokal (key "YYYY-MM") dalam ISO UTC. */
function monthStartIso(key, tz) {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1) - tz * 3600_000).toISOString();
}

function nextMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m += 1;
  if (m > 12) { m = 1; y += 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

function prevMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m -= 1;
  if (m < 1) { m = 12; y -= 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

/** Awal hari ini (waktu lokal) dalam ISO UTC. */
function todayStartIso(tz) {
  const d = shifted(tz);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - tz * 3600_000).toISOString();
}

/** Modifier SQLite untuk datetime(col, modifier), mis. "+7 hours". */
const sqlOffset = (tz) => `${tz >= 0 ? '+' : '-'}${Math.abs(tz)} hours`;

function formatDateId(iso, tz) {
  const d = shifted(tz, Date.parse(iso));
  return `${d.getUTCDate()} ${MONTHS_ID_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

module.exports = {
  MONTHS_ID, currentMonthKey, lastMonths, monthStartIso, nextMonthKey, prevMonthKey,
  todayStartIso, sqlOffset, formatDateId,
};
