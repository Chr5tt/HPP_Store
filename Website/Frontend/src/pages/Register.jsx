import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import { errorMessage, publicApi } from '../services/api';
import useFetch from '../hooks/useFetch';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';

export default function Register() {
  const t = useT();
  const { user, register } = useAuth();
  const { data: config } = useFetch(() => publicApi.config(), []);
  const [form, setForm] = useState({ name: '', email: '', phone: '', store_name: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const closed = config && config.registration_open === false;

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError(t('Konfirmasi password tidak cocok.')); return; }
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
    <AuthLayout>
      <h1 className="auth-title">{t('Selamat bergabung')}</h1>
      <p className="auth-sub">{t('Kelola HPP dan penjualan warung lebih mudah.')}</p>
      {closed && <Alert inline type="warning">{t('Pendaftaran sedang ditutup oleh admin.')}</Alert>}
      <Alert>{error}</Alert>
      <form onSubmit={submit}>
        <div className="field"><label>{t('Nama lengkap')}</label><input className="input" placeholder={t('Nama pemilik warung')} required minLength={2} value={form.name} onChange={set('name')} /></div>
        <div className="field"><label>{t('Email')}</label><input type="email" className="input" placeholder={t('nama@email.com')} required value={form.email} onChange={set('email')} /></div>
        <div className="grid grid-2">
          <div className="field"><label>{t('Nomor telepon')}</label><input className="input" placeholder="08xxxxxxxxxx" value={form.phone} onChange={set('phone')} /></div>
          <div className="field"><label>{t('Nama warung')}</label><input className="input" placeholder={t('Opsional')} value={form.store_name} onChange={set('store_name')} /></div>
        </div>
        <div className="grid grid-2">
          <div className="field"><label>{t('Password')}</label><PasswordInput placeholder={t('Minimal 8 karakter')} required minLength={8} value={form.password} onChange={set('password')} /></div>
          <div className="field"><label>{t('Konfirmasi password')}</label><PasswordInput placeholder={t('Ulangi password')} required value={form.confirm} onChange={set('confirm')} /></div>
        </div>
        <div className="hint mb-16">{t('Password berisi huruf dan angka.')}</div>
        <button className="btn btn-primary btn-block" disabled={busy || closed}>{busy ? t('Memproses...') : t('Buat Akun')}</button>
      </form>
      <div className="auth-foot">{t('Sudah memiliki akun?')} <Link to="/login">{t('Masuk')}</Link></div>
    </AuthLayout>
  );
}
