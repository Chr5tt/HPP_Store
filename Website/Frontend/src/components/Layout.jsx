import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import AccountMenu from './AccountMenu';
import Brand from './Brand';
import GlobalSearch from './GlobalSearch';
import Icon from './Icon';
import { BellButton, ThemeToggle } from './TopActions';

// Pengaturan dan Keluar ada di menu profil (AccountMenu), bukan di daftar ini.
const USER_NAV = [
  { label: '', items: [['/dashboard', 'dashboard', 'Dashboard'], ['/produk', 'box', 'Produk'], ['/kalkulator', 'calc', 'Kalkulator HPP'], ['/penjualan', 'receipt', 'Penjualan'], ['/laporan', 'chart', 'Laporan']] },
];
const ADMIN_NAV = [
  { label: 'Menu Utama', items: [['/dashboard', 'dashboard', 'Dashboard'], ['/admin/produk', 'box', 'Semua Produk'], ['/laporan', 'chart', 'Laporan']] },
  { label: 'Administrasi', items: [['/admin/pengguna', 'users', 'Pengguna'], ['/admin/kategori', 'tag', 'Kategori'], ['/admin/broadcast', 'megaphone', 'Broadcast'], ['/admin/aplikasi', 'gear', 'App Settings'], ['/admin/audit', 'clipboard', 'Audit Log']] },
];

export default function Layout() {
  const { user, unread } = useAuth();
  const t = useT();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('hpp_sidebar_collapsed') === '1'; } catch { return false; }
  });
  const nav = user.role === 'admin' ? ADMIN_NAV : USER_NAV;

  useEffect(() => { setOpen(false); }, [pathname]);

  // Layar kecil: sidebar geser masuk/keluar. Layar desktop: sidebar diringkas jadi ikon (pilihan diingat).
  const toggleMenu = () => {
    if (window.matchMedia('(max-width: 900px)').matches) { setOpen((o) => !o); return; }
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem('hpp_sidebar_collapsed', next ? '1' : '0'); } catch { /* abaikan */ }
      return next;
    });
  };

  return (
    <div className={`app${collapsed ? ' collapsed' : ''}`}>
      <div className="side-slot">
        <aside className={`sidebar${open ? ' open' : ''}`}>
          <Brand to="/dashboard" />
          {nav.map((section, i) => (
            <div key={section.label || i}>
              {i > 0 && <div className="nav-divider" />}
              {section.label && <div className="nav-label">{t(section.label)}</div>}
              {section.items.map(([to, icon, label, end]) => (
                <NavLink key={to} to={to} end={end} title={t(label)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                  <Icon name={icon} />
                  <span>{t(label)}</span>
                  {to === '/notifikasi' && unread > 0 && <span className="count">{unread}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </aside>
        <div className="brand-bar"><Brand to="/dashboard" /></div>
        <button className="edge-toggle" onClick={toggleMenu} aria-label={t('Buka menu')} aria-expanded={!collapsed} title={t('Buka menu')}><Icon name="menu" size={16} /></button>
      </div>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <div className="main-col">
        <header className="topbar">
          <div className="flex items-center">
            <button className="menu-toggle" onClick={toggleMenu} aria-label={t('Buka menu')} aria-expanded={open || !collapsed}><Icon name="menu" /></button>
            <GlobalSearch />
          </div>
          <div className="top-right"><ThemeToggle /><BellButton /><AccountMenu /></div>
        </header>
        <main className="content">
          {user.must_change_password && (
            <div className="alert alert-warning">
              <div>{t('Password Anda masih sementara.')} <Link to="/pengaturan?tab=password">{t('Ganti password sekarang')}</Link>.</div>
            </div>
          )}
          <div key={pathname} className="page-anim"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
