import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import { adminApi, dashboardApi, saleApi } from '../services/api';
import useFetch from '../hooks/useFetch';
import Alert from '../components/Alert';
import BarChart from '../components/BarChart';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { dayLabel, num, rupiah, shortDateTime, weekdayShort } from '../utils/format';

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Omzet 7 hari terakhir, dihitung dari daftar penjualan. */
function lastSevenDays(sales) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ key: dayKey(d), label: weekdayShort(d), revenue: 0 });
  }
  for (const s of sales) {
    const row = days.find((x) => x.key === dayKey(new Date(s.sold_at)));
    if (row) row.revenue += s.quantity * s.unit_price;
  }
  return days;
}

const pad2 = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Petakan baris harian dari server (kunci YYYY-MM-DD, waktu klien) ke 7 hari terakhir. */
function daysFromDaily(daily) {
  const byDay = new Map(daily.map((r) => [r.day, r.revenue]));
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ key: isoDay(d), label: weekdayShort(d), revenue: byDay.get(isoDay(d)) || 0 });
  }
  return out;
}

const sevenDayGroups = (days) => {
  const hi = days.reduce((a, d) => (d.revenue > a.revenue ? d : a), days[0] || { revenue: 0 });
  return days.map((d) => ({ key: d.key, label: d.label, bars: [{ value: d.revenue, tone: d === hi && d.revenue > 0 ? 'hi' : '' }] }));
};

function topProducts(sales) {
  const map = new Map();
  for (const s of sales) {
    const row = map.get(s.product_id) || { id: s.product_id, name: s.product?.name || t('Produk'), emoji: s.product?.emoji || '🍽️', qty: 0 };
    row.qty += s.quantity;
    map.set(s.product_id, row);
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 4);
}

function AdminDashboard() {
  const t = useT();
  const { user } = useAuth();
  const tz = -new Date().getTimezoneOffset();
  const { data, error, loading } = useFetch(() => adminApi.stats(), []);
  const { data: ov } = useFetch(() => adminApi.overview({ days: 7, tz }), [tz]);
  const { data: owners } = useFetch(() => adminApi.users({ role: 'user' }), []);
  const groups = useMemo(() => sevenDayGroups(daysFromDaily(ov?.daily || [])), [ov]);

  return (
    <>
      <PageHeader title="Dashboard" subtitle={t('Halo, {name}. Ringkasan seluruh sistem.', { name: user.name })} />
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="grid grid-4 mb-24">
          <StatCard icon="users" tint="green" label={t('Pemilik Warung')} value={num(data.users)} to="/admin/pengguna" />
          <StatCard icon="box" tint="blue" label={t('Produk Aktif')} value={num(data.products)} to="/admin/produk" />
          <StatCard icon="receipt" tint="orange" label={t('Unit Terjual')} value={num(data.sales)} />
          <StatCard icon="chart" tint="purple" label={t('Total Omzet')} value={rupiah(data.revenue)} />
        </div>
      )}

      <div className="split split-wide">
        <div className="card">
          <div className="card-title">{t('Omzet seluruh toko')}</div>
          <div className="card-sub">{t('Performa omzet 7 hari terakhir')}</div>
          {ov ? <BarChart groups={groups} /> : <Loading />}
        </div>
        <div className="card">
          <div className="card-title">{t('Produk terlaris')}</div>
          <div className="card-sub">{t('Dari seluruh toko')}</div>
          {ov && ov.top_products.length === 0 && <div className="muted">{t('Belum ada penjualan.')}</div>}
          {ov?.top_products.map((p) => (
            <Link to={`/admin/produk/${p.id}`} key={p.id} className="rank" style={{ textDecoration: 'none' }}>
              <span className="rank-icon">{p.emoji || '🍽️'}</span>
              <span><div className="strong">{p.name}</div><div className="muted small">{t('{count} porsi', { count: num(p.units) })}</div></span>
            </Link>
          ))}
        </div>
      </div>

      <div className="flex between items-center">
        <h2 className="section-title">{t('Pemilik warung terbaru')}</h2>
        <Link to="/admin/pengguna" className="link-btn" style={{ textDecoration: 'none', marginTop: 16 }}>{t('Lihat semua')}</Link>
      </div>
      <div className="card card-flush" style={{ padding: 8 }}>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>{t('Nama')}</th><th>{t('Email')}</th><th>{t('Status')}</th><th>{t('Login terakhir')}</th></tr></thead>
            <tbody>
              {owners && owners.length === 0 && <tr><td colSpan="4" className="tbl-empty">{t('Belum ada pemilik warung.')}</td></tr>}
              {owners?.slice(0, 5).map((u) => (
                <tr key={u.id}>
                  <td><Link to={`/admin/pengguna/${u.id}`} className="strong">{u.name}</Link></td>
                  <td>{u.email}</td>
                  <td><span className={`pill ${u.status === 'active' ? 'pill-good' : 'pill-low'}`}>{u.status === 'active' ? t('Aktif') : t('Nonaktif')}</span></td>
                  <td>{u.last_login_at ? shortDateTime(u.last_login_at) : t('Belum pernah')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function UserDashboard() {
  const t = useT();
  const { data, error, loading } = useFetch(() => dashboardApi.get(), []);
  const { data: sales } = useFetch(() => saleApi.list({ limit: 200 }), []);
  const days = useMemo(() => lastSevenDays(sales || []), [sales]);
  const top = useMemo(() => topProducts(sales || []), [sales]);
  const groups = useMemo(() => sevenDayGroups(days), [days]);

  return (
    <>
      <PageHeader title="Dashboard" subtitle={t('Pantau performa warung Anda hari ini.')}>
        <Link className="btn btn-primary" to="/produk/baru">{t('+ Produk Baru')}</Link>
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="grid grid-4 mb-24">
          <StatCard icon="box" tint="green" label={t('Total Produk')} value={data.products_count} to="/produk" />
          <StatCard icon="receipt" tint="blue" label={t('Unit Terjual')} value={num(data.total_sales)} to="/penjualan" />
          <StatCard icon="chart" tint="orange" label={t('Total Omzet')} value={rupiah(data.total_revenue)} to="/laporan" />
          <StatCard icon="bell" tint="purple" label={t('Notifikasi Baru')} value={data.unread_notifications} hint={data.unread_notifications > 0 ? t('Perlu ditinjau') : t('Semua sudah dibaca')} to="/notifikasi" />
        </div>
      )}

      <div className="split split-wide">
        <div className="card">
          <div className="card-title">{t('Ringkasan penjualan')}</div>
          <div className="card-sub">{t('Performa omzet 7 hari terakhir')}</div>
          <BarChart groups={groups} />
        </div>
        <div className="card">
          <div className="card-title">{t('Produk terlaris')}</div>
          <div className="card-sub">{t('Berdasarkan penjualan terbaru')}</div>
          {top.length === 0 && <div className="muted">{t('Belum ada penjualan.')}</div>}
          {top.map((p) => (
            <Link to={`/produk/${p.id}`} key={p.id} className="rank" style={{ textDecoration: 'none' }}>
              <span className="rank-icon">{p.emoji}</span>
              <span><div className="strong">{p.name}</div><div className="muted small">{t('{count} porsi', { count: p.qty })}</div></span>
            </Link>
          ))}
        </div>
      </div>

      <h2 className="section-title">{t('Aktivitas terbaru')}</h2>
      <div className="card card-flush">
        {(!sales || sales.length === 0) && <div className="activity muted">{t('Belum ada aktivitas penjualan.')}</div>}
        {sales?.slice(0, 5).map((s) => (
          <div className="activity" key={s.id}>
            <span className="strong">{t('✓  Penjualan {name} · {qty} porsi', { name: s.product?.name, qty: s.quantity })}</span>
            <span className="when">{dayLabel(s.sold_at)}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  return user.role === 'admin' ? <AdminDashboard /> : <UserDashboard />;
}
