import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminApi, dashboardApi } from '../services/api';
import useFetch from '../hooks/useFetch';
import Alert from '../components/Alert';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import { rupiah } from '../utils/format';

function Stat({ label, value, to }) {
  const body = (
    <div className="card h-100"><div className="card-body">
      <div className="text-secondary small">{label}</div>
      <div className="stat-value">{value}</div>
    </div></div>
  );
  return <div className="col-6 col-lg-3">{to ? <Link to={to} className="text-decoration-none text-reset">{body}</Link> : body}</div>;
}

export default function Dashboard() {
  const { user, store } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data, error, loading } = useFetch(() => (isAdmin ? adminApi.stats() : dashboardApi.get()), [isAdmin]);

  return (
    <>
      <PageHeader title={`Halo, ${user.name}`} subtitle={isAdmin ? 'Ringkasan seluruh sistem' : (store?.name || 'Ringkasan warung Anda')}>
        {!isAdmin && <Link className="btn btn-primary" to="/produk/baru">+ Produk Baru</Link>}
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (isAdmin ? (
        <div className="row g-3">
          <Stat label="Pemilik warung" value={data.users} to="/admin/pengguna" />
          <Stat label="Produk aktif" value={data.products} to="/admin/produk" />
          <Stat label="Unit terjual" value={data.sales} />
          <Stat label="Total omzet" value={rupiah(data.revenue)} />
        </div>
      ) : (
        <div className="row g-3">
          <Stat label="Produk" value={data.products_count} to="/produk" />
          <Stat label="Unit terjual" value={data.total_sales} to="/penjualan" />
          <Stat label="Total omzet" value={rupiah(data.total_revenue)} to="/laporan" />
          <Stat label="Notifikasi baru" value={data.unread_notifications} to="/notifikasi" />
        </div>
      ))}
    </>
  );
}
