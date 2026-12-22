import { Link } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import { profileApi } from '../services/api';
import Icon from './Icon';

/** Tombol cepat di header: ganti tema terang/gelap. */
export function ThemeToggle() {
  const t = useT();
  const { settings, sync } = useAuth();
  const dark = Boolean(settings?.dark_mode);
  const toggle = async () => {
    const next = !dark;
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light'); // terasa instan
    try { await profileApi.updateSettings({ dark_mode: next }); await sync(); } catch { document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light'); }
  };
  return (
    <button type="button" className={`theme-toggle${dark ? ' dark' : ''}`} onClick={toggle} aria-label={dark ? t('Ganti ke mode terang') : t('Ganti ke mode gelap')} title={dark ? t('Mode terang') : t('Mode gelap')}>
      <span className="tt-ic sun"><Icon name="sun" size={15} /></span>
      <span className="tt-ic moon"><Icon name="moon" size={15} /></span>
      <i className="tt-knob" />
    </button>
  );
}

/** Lonceng notifikasi dengan jumlah yang belum dibaca. */
export function BellButton() {
  const t = useT();
  const { unread } = useAuth();
  return (
    <Link to="/notifikasi" className="bell-btn" aria-label={t('Notifikasi')} title={t('Notifikasi')}>
      <Icon name="bell" size={19} />
      {unread > 0 && <span className="bell-badge">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  );
}
