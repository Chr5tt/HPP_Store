import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import Icon from './Icon';

/** Profil di bilah atas. Klik membuka menu Pengaturan dan Keluar. */
export default function AccountMenu() {
  const { user, logout } = useAuth();
  const t = useT();
  const navigate = useNavigate();
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const initial = (user.name || '?').trim().charAt(0).toUpperCase();

  const toggle = () => {
    if (pos) { setPos(null); return; }
    const r = btnRef.current.getBoundingClientRect();
    // Menu terbuka tepat di bawah bilah atas, bukan di bawah tombol (bilah atas lebih tinggi dari tombol).
    const bar = btnRef.current.closest('.topbar')?.getBoundingClientRect().bottom ?? r.bottom;
    setPos({ top: bar + 6, right: window.innerWidth - r.right });
  };

  useEffect(() => {
    if (!pos) return undefined;
    const close = () => setPos(null);
    const outside = (e) => { if (!popRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) close(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  const onLogout = async () => {
    setPos(null);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <button ref={btnRef} type="button" className="topbar-user" aria-haspopup="menu" aria-expanded={Boolean(pos)} aria-label={t('Menu akun')} onClick={toggle}>
        <span className="avatar avatar-sm">{initial}</span>
        <span className="uname">{user.name.split(' ')[0]}</span>
        <Icon name="chevron-down" size={15} />
      </button>
      {pos && createPortal(
        <div ref={popRef} className="menu-pop account-pop" role="menu" style={{ position: 'fixed', top: pos.top, right: pos.right, width: 240 }}>
          <div className="account-head">
            <span className="avatar">{initial}</span>
            <div style={{ minWidth: 0 }}>
              <div className="strong account-name">{user.name}</div>
              <div className="muted small account-mail">{user.email}</div>
            </div>
          </div>
          <div className="menu-sep" />
          <Link to="/pengaturan" role="menuitem" className="menu-item" onClick={() => setPos(null)}><Icon name="sliders" size={15} />{t('Pengaturan')}</Link>
          <div className="menu-sep" />
          <button type="button" role="menuitem" className="menu-item danger" onClick={onLogout}><Icon name="logout" size={15} />{t('Keluar')}</button>
        </div>,
        document.body,
      )}
    </>
  );
}
