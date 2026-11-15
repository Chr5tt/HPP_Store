import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';
import Alert from '../components/Alert';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.must_change_password ? '/pengaturan?tab=password' : (location.state?.from?.pathname || '/')} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="card auth-card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h4 text-center mb-1">🍳 WarungKu HPP</h1>
          <p className="text-center text-secondary mb-4">Masuk ke akun Anda</p>
          <Alert>{error}</Alert>
          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" type="email" className="form-control" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="password">Password</label>
              <input id="password" type="password" className="form-control" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Memproses...' : 'Masuk'}</button>
          </form>
          <div className="text-center mt-3 small">Belum punya akun? <Link to="/register">Daftar</Link></div>
        </div>
      </div>
    </div>
  );
}
