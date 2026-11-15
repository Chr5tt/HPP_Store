import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="text-center py-5">
      <h1 className="h3">Halaman tidak ditemukan</h1>
      <Link to="/" className="btn btn-primary mt-3">Kembali ke Dashboard</Link>
    </div>
  );
}
