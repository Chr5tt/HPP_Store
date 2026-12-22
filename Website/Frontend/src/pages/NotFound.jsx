import { Link } from 'react-router-dom';
import { useT } from '../context/AuthContext';

export default function NotFound() {
  const t = useT();
  return (
    <div className="card" style={{ textAlign: 'center', padding: 56 }}>
      <h1 className="page-title">{t('Halaman tidak ditemukan')}</h1>
      <p className="page-sub mb-24">{t('Alamat yang Anda buka tidak tersedia.')}</p>
      <Link to="/dashboard" className="btn btn-primary">{t('Kembali ke Dashboard')}</Link>
    </div>
  );
}
