import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { adminApi, dashboardApi } from '../services/api';
import { num, rupiah, shortDateTime } from '../utils/format';
import Alert from '../components/Alert';
import BarChart from '../components/BarChart';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import StatCard from '../components/StatCard';
import { ActivityList, FinanceCard, RANGE_LONG, RANGES, RangeTabs, TopList, pctChange } from '../components/dash';

const tzMinutes = () => -new Date().getTimezoneOffset();
const SUBTITLE = { '7d': 'Performa omzet 7 hari terakhir', '30d': 'Performa omzet 30 hari terakhir', '3m': 'Performa omzet 3 bulan terakhir (per minggu)', '1y': 'Performa omzet 1 tahun terakhir (per bulan)' };

/** Pilihan periode + semua data dasbor (pengguna atau admin) memakai satu rentang yang sama. */
function usePeriod(fetcher) {
  const [range, setRange] = useState('7d');
  const tz = tzMinutes();
  const res = useFetch(() => fetcher({ range, tz }), [range, tz]);
  return { range, setRange, ...res };
}

const barGroups = (series) => series.map((s, i) => ({ key: s.key, label: s.label, bars: [{ value: s.revenue, name: 'Omzet', tone: i === series.length - 1 ? 'hi' : '' }] }));

function PeriodSelect({ range, setRange }) {
  const t = useT();
  return (
    <Select className="select" style={{ width: 'auto' }} value={range} onChange={(e) => setRange(e.target.value)}>
      {RANGES.map(([k]) => <option key={k} value={k}>{t(RANGE_LONG[k])}</option>)}
    </Select>
  );
}

function ChartCard({ title, range, setRange, series }) {
  const t = useT();
  return (
    <div className="card">
      <div className="card-head">
        <div><div className="card-title">{title}</div><div className="card-sub">{t(SUBTITLE[range])}</div></div>
        <RangeTabs value={range} onChange={setRange} />
      </div>
      <BarChart groups={barGroups(series)} />
    </div>
  );
}

function Shortcuts({ items }) {
  const t = useT();
  return (
    <div className="card shortcuts">
      <div className="card-title">{t('Pintasan')}</div>
      <div className="card-sub">{t('Langsung ke fitur yang sering dipakai')}</div>
      {items.map(([to, icon, label, desc]) => (
        <Link to={to} className="short-row" key={to}>
          <span className="short-ic"><Icon name={icon} size={18} /></span>
          <span className="short-main"><b>{t(label)}</b><span>{t(desc)}</span></span>
          <Icon name="arrowright" size={16} />
        </Link>
      ))}
    </div>
  );
}

function useOpenProduct() {
  const t = useT();
  const toast = useToast();
  return (e, p) => {
    if (!p.deleted) return;
    e.preventDefault(); // produk sudah dihapus: cukup beri tahu lewat pop up, tidak perlu membuka halamannya
    toast.info(t('Produk \"{name}\" sudah dihapus, jadi halamannya tidak bisa dibuka.', { name: p.name }));
  };
}

function AdminDashboard() {
  const t = useT();
  const { user } = useAuth();
  const openProduct = useOpenProduct();
  const { range, setRange, data, error, loading } = usePeriod(adminApi.dashboard);
  const { data: owners } = useFetch(() => adminApi.users({ role: 'user' }), []);
  const c = data?.counts;
  const units = useMemo(() => data?.series.map((s) => s.units) || [], [data]);
  const revenue = useMemo(() => data?.series.map((s) => s.revenue) || [], [data]);

  return (
    <div className="dash dash-admin">
      <PageHeader title={t('Selamat Datang, {name}', { name: user.name.split(' ')[0] })} subtitle={t('Halo, {name}. Ringkasan seluruh sistem.', { name: user.name })}>
        <PeriodSelect range={range} setRange={setRange} />
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="grid grid-4 mb-24">
            <StatCard icon="users" tint="green" label={t('Pemilik Warung')} value={num(c.users)} deltaText={c.users_new ? t('+{n} baru', { n: c.users_new }) : undefined} to="/admin/pengguna" />
            <StatCard icon="box" tint="blue" label={t('Produk Aktif')} value={num(c.products)} deltaText={c.products_new ? t('+{n} baru', { n: c.products_new }) : undefined} to="/admin/produk" />
            <StatCard icon="receipt" tint="orange" label={t('Unit Terjual')} value={num(data.totals.units)} delta={pctChange(data.totals.units, data.prev.units)} spark={units} />
            <StatCard icon="chart" tint="purple" label={t('Total Omzet')} value={rupiah(data.totals.revenue)} delta={pctChange(data.totals.revenue, data.prev.revenue)} spark={revenue} to="/laporan" />
          </div>
          <div className="split split-wide mb-24">
            <ChartCard title={t('Omzet seluruh toko')} range={range} setRange={setRange} series={data.series} />
            <FinanceCard totals={data.totals} prev={data.prev} />
          </div>
          <div className="grid grid-3 mb-24">
            <TopList items={data.top} linkFor={(p) => `/admin/produk/${p.id}`} onOpen={openProduct} all="/admin/produk" />
            <ActivityList items={data.activity} all="/admin/audit" />
            <Shortcuts items={[['/admin/pengguna', 'users', 'Kelola pengguna', 'Tambah, ubah, atau nonaktifkan akun'], ['/laporan', 'chart', 'Laporan per pengguna', 'Filter laporan tiap pemilik warung'], ['/admin/broadcast', 'megaphone', 'Kirim broadcast', 'Pengumuman ke semua atau satu pengguna'], ['/admin/audit', 'clipboard', 'Audit log', 'Pantau aktivitas penting sistem']]} />
          </div>
        </>
      )}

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
    </div>
  );
}

function UserDashboard() {
  const t = useT();
  const { user } = useAuth();
  const openProduct = useOpenProduct();
  const { range, setRange, data, error, loading } = usePeriod(dashboardApi.overview);
  const units = useMemo(() => data?.series.map((s) => s.units) || [], [data]);
  const revenue = useMemo(() => data?.series.map((s) => s.revenue) || [], [data]);

  return (
    <div className="dash dash-user">
      <PageHeader title={t('Selamat Datang, {name}', { name: user.name.split(' ')[0] })} subtitle={t('Pantau performa warung Anda hari ini.')}>
        <PeriodSelect range={range} setRange={setRange} />
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="grid grid-4 mb-24">
            <StatCard icon="box" tint="green" label={t('Total Produk')} value={num(data.counts.products)} deltaText={data.counts.products_new ? t('+{n} baru', { n: data.counts.products_new }) : undefined} to="/produk" />
            <StatCard icon="receipt" tint="blue" label={t('Unit Terjual')} value={num(data.totals.units)} delta={pctChange(data.totals.units, data.prev.units)} spark={units} to="/penjualan" />
            <StatCard icon="chart" tint="orange" label={t('Total Omzet')} value={rupiah(data.totals.revenue)} delta={pctChange(data.totals.revenue, data.prev.revenue)} spark={revenue} to="/laporan" />
            <StatCard icon="bell" tint="purple" label={t('Notifikasi Baru')} value={data.unread} hint={data.unread > 0 ? t('Perlu ditinjau') : t('Semua sudah dibaca')} action={t('Lihat Detail')} to="/notifikasi" />
          </div>
          <div className="split split-wide mb-24">
            <ChartCard title={t('Ringkasan penjualan')} range={range} setRange={setRange} series={data.series} />
            <FinanceCard totals={data.totals} prev={data.prev} />
          </div>
          <div className="grid grid-3 mb-24">
            <TopList items={data.top} linkFor={(p) => `/produk/${p.id}`} onOpen={openProduct} all="/produk" />
            <ActivityList items={data.activity} all="/penjualan" />
            <Shortcuts items={[['/penjualan', 'receipt', 'Catat penjualan', 'Rekam transaksi hari ini'], ['/kalkulator', 'calc', 'Hitung HPP', 'Cari harga jual yang tepat'], ['/laporan', 'chart', 'Lihat laporan', 'Omzet, HPP, dan laba per periode']]} />
          </div>
        </>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  return user.role === 'admin' ? <AdminDashboard /> : <UserDashboard />;
}
