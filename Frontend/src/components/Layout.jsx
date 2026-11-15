import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const USER_LINKS = [
  ['/', '🏠', 'Dashboard', true],
  ['/produk', '🍽️', 'Produk'],
  ['/kalkulator', '🧮', 'Kalkulator HPP'],
  ['/penjualan', '🧾', 'Penjualan'],
  ['/laporan', '📊', 'Laporan'],
  ['/notifikasi', '🔔', 'Notifikasi'],
  ['/pengaturan', '⚙️', 'Pengaturan'],
];
const ADMIN_LINKS = [
  ['/', '🏠', 'Dashboard', true],
  ['/admin/produk', '🍽️', 'Semua Produk'],
  ['/admin/pengguna', '👥', 'Pengguna'],
  ['/admin/kategori', '🏷️', 'Kategori'],
  ['/admin/broadcast', '📢', 'Notifikasi Massal'],
  ['/admin/aplikasi', '🛠️', 'Pengaturan Aplikasi'],
  ['/admin/audit', '📜', 'Audit Log'],
  ['/notifikasi', '🔔', 'Notifikasi'],
  ['/pengaturan', '⚙️', 'Akun Saya'],
];

export default function Layout() {
  const { user, store, unread, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = user.role === 'admin' ? ADMIN_LINKS : USER_LINKS;

  const onLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="navbar bg-body-tertiary border-bottom px-3">
        <div className="d-flex align-items-center gap-2">
          <button className="btn btn-outline-secondary btn-sm d-md-none" onClick={() => setOpen((o) => !o)} aria-label="Menu">☰</button>
          <Link to="/" className="navbar-brand fw-bold mb-0">🍳 WarungKu HPP</Link>
        </div>
        <div className="d-flex align-items-center gap-3">
          <div className="text-end d-none d-sm-block lh-sm">
            <div className="fw-semibold">{user.name}</div>
            <div className="small text-secondary">{user.role === 'admin' ? 'Admin' : (store?.name || 'Pemilik Warung')}</div>
          </div>
          <button className="btn btn-outline-danger btn-sm" onClick={onLogout}>Keluar</button>
        </div>
      </header>

      <div className="d-flex">
        <nav className={`sidebar border-end bg-body-tertiary p-2 ${open ? 'd-block' : 'd-none'} d-md-block`}>
          {links.map(([to, icon, label, end]) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
              <span>{icon} {label}</span>
              {to === '/notifikasi' && unread > 0 && <span className="badge text-bg-danger rounded-pill">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <main className="flex-grow-1 p-3 p-md-4 content">
          {user.must_change_password && (
            <div className="alert alert-warning">
              Password Anda masih sementara. <Link to="/pengaturan?tab=password">Ganti password sekarang</Link>.
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
