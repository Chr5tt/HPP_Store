import Icon from './Icon';
import { ICON_PATHS, LEGACY_EMOJI, NOTIF_LEGACY } from './productIcons';

export const DEFAULT_PRODUCT_ICON = 'bowl';

/** Ubah nilai tersimpan (kunci ikon, atau emoji lama) menjadi kunci ikon yang valid. */
export function resolveIcon(v) {
  const s = String(v || '').replace(/\uFE0F/g, '').trim();
  if (ICON_PATHS[s]) return s;
  return LEGACY_EMOJI[s] || DEFAULT_PRODUCT_ICON;
}

/** Ikon produk (SVG garis) menggantikan emoji. */
export default function ProductIcon({ name, size = 18, className = '' }) {
  return (
    <svg className={`pi ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: '0 0 auto' }}>
      {ICON_PATHS[resolveIcon(name)]}
    </svg>
  );
}

const NOTIF_KEYS = ['megaphone', 'trash', 'userplus', 'lock', 'key', 'bell', 'info', 'check', 'receipt', 'chart', 'box'];
/** Ikon notifikasi; nilai emoji lama otomatis dipetakan. */
export function NotifIcon({ name, size = 18 }) {
  const s = String(name || '').replace(/\uFE0F/g, '').trim();
  const key = NOTIF_KEYS.includes(s) ? s : NOTIF_LEGACY[s] || 'bell';
  return <Icon name={key} size={size} />;
}
