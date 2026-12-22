import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import { errorMessage } from '../services/api';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';

export default function Login() {
  const t = useT();
  const { user, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.must_change_password ? '/pengaturan?tab=password' : (location.state?.from?.pathname || '/dashboard')} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password, remember);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="auth-title">{t('Selamat datang kembali')}</h1>
      <p className="auth-sub">{t('Kelola HPP dan penjualan warung lebih mudah.')}</p>
      <Alert>{error}</Alert>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">{t('Email')}</label>
          <input id="email" type="email" className="input" placeholder={t('nama@email.com')} required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="password">{t('Password')}</label>
          <PasswordInput id="password" placeholder={t('Masukkan password')} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div className="login-row mb-24">
          <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> {t('Ingat saya')}</label>
          <Link to="/lupa-password" state={{ email: form.email }} className="login-forgot">{t('Lupa password?')}</Link>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('Memproses...') : t('Masuk ke Dashboard')}</button>
      </form>
      <div className="auth-foot">{t('Belum punya akun?')} <Link to="/register">{t('Daftar sekarang')}</Link></div>
    </AuthLayout>
  );
}
