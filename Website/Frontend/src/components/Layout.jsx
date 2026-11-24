import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import AccountMenu from './AccountMenu';
import Brand from './Brand';
import Icon from './Icon';

// Pengaturan dan Keluar ada di menu profil (AccountMenu), bukan di daftar ini.
const USER_NAV = [
  { label: 'Menu Utama', items: [['/', 'dashboard', 'Dashboard', true], ['/produk', 'box', 'Produk'], ['/kalkulator', 'calc', 'Kalkulator HPP'], ['/penjualan', 'receipt', 'Penjualan'], ['/laporan', 'chart', 'Laporan'], ['/notifikasi', 'bell', 'Notifikasi']] },
];
const ADMIN_NAV = [
  { label: 'Menu Utama', items: [['/', 'dashboard', 'Dashboard', true], ['/notifikasi', 'bell', 'Notifikasi']] },
  { label: 'Administrasi', items: [['/admin/pengguna', 'users', 'Pengguna'], ['/admin/kategori', 'tag', 'Kategori'], ['/admin/broadcast', 'megaphone', 'Broadcast'], ['/admin/aplikasi', 'gear', 'App Settings'], ['/admin/audit', 'clipboard', 'Audit Log'], ['/admin/produk', 'box', 'Semua Produk']] },
];

const CRUMBS = [
  [/^\/$/, 'Dashboard'], [/^\/produk$/, 'Daftar Produk'], [/^\/produk\/baru$/, 'Tambah Produk'], [/^\/produk\/\d+$/, 'Detail Produk'], [/^\/produk\/\d+\/ubah$/, 'Ubah Produk'],
  [/^\/kalkulator$/, 'Kalkulator HPP'], [/^\/penjualan$/, 'Penjualan'], [/^\/laporan$/, 'Laporan'], [/^\/notifikasi$/, 'Notifikasi'], [/^\/pengaturan$/, 'Pengaturan'],
  [/^\/admin\/pengguna$/, 'Admin – Pengguna'], [/^\/admin\/pengguna\/\d+$/, 'Admin – Profil Pengguna'], [/^\/admin\/kategori$/, 'Admin – Kategori'], [/^\/admin\/broadcast$/, 'Admin – Broadcast'],
  [/^\/admin\/aplikasi$/, 'Admin – App Settings'], [/^\/admin\/audit$/, 'Admin – Audit Log'], [/^\/admin\/produk$/, 'Admin – Semua Produk'],
  [/^\/admin\/produk\/\d+$/, 'Admin – Detail Produk'], [/^\/admin\/produk\/\d+\/ubah$/, 'Admin – Ubah Produk'],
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
  const crumb = (CRUMBS.find(([re]) => re.test(pathname)) || [null, ''])[1];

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
          <Brand />
          {nav.map((section, i) => (
            <div key={section.label}>
              {i > 0 && <div className="nav-divider" />}
              <div className="nav-label">{t(section.label)}</div>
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
        <button className="edge-toggle" onClick={toggleMenu} aria-label={t('Buka menu')} aria-expanded={!collapsed} title={t('Buka menu')}><Icon name="menu" size={16} /></button>
      </div>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <div className="main-col">
        <header className="topbar">
          <div className="flex items-center">
            <button className="menu-toggle" onClick={toggleMenu} aria-label={t('Buka menu')} aria-expanded={open || !collapsed}><Icon name="menu" /></button>
            <span className="crumb"><span className="crumb-root">WarungKu HPP / </span><b>{t(crumb)}</b></span>
          </div>
          <AccountMenu />
        </header>
        <main className="content">
          {user.must_change_password && (
            <div className="alert alert-warning">
              <div>{t('Password Anda masih sementara.')} <Link to="/pengaturan?tab=password">{t('Ganti password sekarang')}</Link>.</div>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
