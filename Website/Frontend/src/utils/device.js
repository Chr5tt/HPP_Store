// Kode model -> nama pasar (hanya yang pasti; model lain ditampilkan apa adanya).
const MODEL_NAMES = {
  M2010J19CG: 'POCO M3', M2010J19CI: 'POCO M3', M2010J19SG: 'Redmi 9T', M2007J20CG: 'POCO X3 NFC', M2102J20SG: 'POCO X3 Pro',
  'SM-S918B': 'Galaxy S23 Ultra', 'SM-S908B': 'Galaxy S22 Ultra', 'SM-A546E': 'Galaxy A54 5G', 'SM-A135F': 'Galaxy A13', 'SM-A325F': 'Galaxy A32', 'SM-A525F': 'Galaxy A52',
};
export const modelName = (code) => (code ? MODEL_NAMES[String(code).trim()] || String(code).trim() : '');

/** Ringkas user-agent browser menjadi "Chrome · Android" beserta jenis perangkatnya. */
export function describeDevice(ua, deviceHeader = '') {
  if (!ua && !deviceHeader) return null;
  ua = ua || '';
  let browser = 'Browser';
  if (/Edg(e|A|iOS)?\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS/.test(ua)) browser = 'Firefox';
  else if (/Chrome\/|CriOS/.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';
  else if (/PostmanRuntime|curl|axios|node/i.test(ua)) browser = 'Aplikasi/API';

  let os = 'Tidak diketahui';
  let model = '';
  if (/Windows NT/.test(ua)) os = 'Windows';
  else if (/Android/.test(ua)) { os = 'Android'; model = (/Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(ua)?.[1] || '').trim(); }
  else if (/iPhone/.test(ua)) { os = 'iOS'; model = 'iPhone'; }
  else if (/iPad/.test(ua)) { os = 'iPadOS'; model = 'iPad'; }
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  const tablet = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua));
  const phone = !tablet && (/Mobi|iPhone/.test(ua));
  const kind = tablet ? 'Tablet' : phone ? 'HP' : 'Komputer';
  const raw = (deviceHeader || (model && model !== 'K' ? model : '')).trim();
  return { browser, os, model: modelName(raw), kind, label: `${browser} · ${os}`, hidden: os === 'Android' && !raw };
}
