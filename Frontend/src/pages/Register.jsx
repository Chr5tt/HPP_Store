import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage, publicApi } from '../services/api';
import useFetch from '../hooks/useFetch';
import Alert from '../components/Alert';

export default function Register() {
  const { user, register } = useAuth();
  const { data: config } = useFetch(() => publicApi.config(), []);
  const [form, setForm] = useState({ name: '', email: '', phone: '', store_name: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const closed = config && config.registration_open === false;

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Konfirmasi password tidak cocok.'); return; }
    setBusy(true);
    setError('');
    try {
      const { confirm, ...body } = form;
      await register(body);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="card auth-card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h4 text-center mb-1">Daftar Pemilik Warung</h1>
          <p className="text-center text-secondary mb-4">Hitung HPP dan catat penjualan warung Anda</p>
          {closed && <Alert type="warning">Pendaftaran sedang ditutup oleh admin.</Alert>}
          <Alert>{error}</Alert>
          <form onSubmit={submit}>
            <div className="mb-3"><label className="form-label">Nama</label><input className="form-control" required minLength={2} value={form.name} onChange={set('name')} /></div>
            <div className="mb-3"><label className="form-label">Email</label><input type="email" className="form-control" required value={form.email} onChange={set('email')} /></div>
            <div className="row g-2 mb-3">
              <div className="col-md-6"><label className="form-label">Telepon (opsional)</label><input className="form-control" value={form.phone} onChange={set('phone')} /></div>
              <div className="col-md-6"><label className="form-label">Nama toko (opsional)</label><input className="form-control" value={form.store_name} onChange={set('store_name')} /></div>
            </div>
            <div className="mb-3"><label className="form-label">Password</label><input type="password" className="form-control" required minLength={8} value={form.password} onChange={set('password')} /><div className="form-text">Minimal 8 karakter, berisi huruf dan angka.</div></div>
            <div className="mb-3"><label className="form-label">Ulangi password</label><input type="password" className="form-control" required value={form.confirm} onChange={set('confirm')} /></div>
            <button className="btn btn-primary w-100" disabled={busy || closed}>{busy ? 'Memproses...' : 'Daftar'}</button>
          </form>
          <div className="text-center mt-3 small">Sudah punya akun? <Link to="/login">Masuk</Link></div>
        </div>
      </div>
    </div>
  );
}
