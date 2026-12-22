import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useT } from '../context/AuthContext';
import { authApi, errorMessage } from '../services/api';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';

export default function LupaPassword() {
  const t = useT();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="auth-title">{t('Lupa password')}</h1>
      <p className="auth-sub">{t('Masukkan email akunmu. Kami akan mengirim link untuk membuat password baru.')}</p>
      {sent ? (
        <>
          <Alert inline type="success">{t('Jika email {email} terdaftar, link reset password sudah dikirim. Link berlaku 30 menit. Cek juga folder spam.', { email })}</Alert>
          <button type="button" className="btn btn-block" onClick={() => setSent(false)} disabled={busy}>{t('Kirim ulang')}</button>
        </>
      ) : (
        <>
          <Alert>{error}</Alert>
          <form onSubmit={submit}>
            <div className="field mb-24">
              <label htmlFor="email">{t('Email')}</label>
              <input id="email" type="email" className="input" placeholder={t('nama@email.com')} required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('Mengirim...') : t('Kirim link reset')}</button>
          </form>
        </>
      )}
      <div className="auth-foot">{t('Ingat password?')} <Link to="/login">{t('Kembali ke login')}</Link></div>
    </AuthLayout>
  );
}
