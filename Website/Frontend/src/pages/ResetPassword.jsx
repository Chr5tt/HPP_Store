import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useT } from '../context/AuthContext';
import { authApi, errorMessage } from '../services/api';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';

export default function ResetPassword() {
  const t = useT();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm_password: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) { setError(t('Konfirmasi password tidak cocok.')); return; }
    setBusy(true);
    setError('');
    try {
      await authApi.resetPassword({ token, ...form });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="auth-title">{t('Buat password baru')}</h1>
      <p className="auth-sub">{t('Minimal 8 karakter, berisi huruf dan angka.')}</p>
      {!token ? (
        <Alert inline>{t('Link reset tidak valid. Minta link baru dari halaman lupa password.')}</Alert>
      ) : done ? (
        <>
          <Alert inline type="success">{t('Password berhasil diganti. Silakan masuk dengan password baru.')}</Alert>
          <Link to="/login" className="btn btn-primary btn-block">{t('Masuk sekarang')}</Link>
        </>
      ) : (
        <>
          <Alert>{error}</Alert>
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="password">{t('Password baru')}</label>
              <PasswordInput id="password" required autoFocus value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="field mb-24">
              <label htmlFor="confirm">{t('Ulangi password baru')}</label>
              <PasswordInput id="confirm" required value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
            </div>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('Menyimpan...') : t('Simpan password baru')}</button>
          </form>
        </>
      )}
      <div className="auth-foot auth-foot-links"><Link to="/lupa-password">{t('Minta link baru')}</Link><span className="auth-sep" aria-hidden="true" /><Link to="/login">{t('Kembali ke login')}</Link></div>
    </AuthLayout>
  );
}
