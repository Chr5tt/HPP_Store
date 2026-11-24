import { useState } from 'react';
import { adminApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import PageHeader from '../../components/PageHeader';
import { useT } from '../../context/AuthContext';

export default function Broadcast() {
  const t = useT();
  const { data: recipients } = useFetch(() => adminApi.users({ role: 'user', status: 'active' }), []);
  const [form, setForm] = useState({ title: '', body: '' });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const count = recipients ? recipients.length : null;

  const submit = async (e) => {
    e.preventDefault();
    if (!window.confirm(t('Kirim notifikasi ini ke semua pemilik warung aktif?'))) return;
    setBusy(true);
    try {
      const r = await adminApi.broadcast(form);
      setMsg({ type: 'success', text: t('Terkirim ke {count} pengguna.', { count: r.sent }) });
      setForm({ title: '', body: '' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t('Notifikasi Massal')} subtitle={t('Kirim pengumuman kepada seluruh pemilik warung aktif.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <div className="split split-wide">
        <form className="card" onSubmit={submit}>
          <div className="card-title mb-16">{t('Buat pengumuman')}</div>
          <div className="field"><label>{t('Judul notifikasi')}</label><input className="input" required minLength={2} maxLength={191} placeholder={t('Informasi pemeliharaan sistem')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="field"><label>{t('Isi pesan')}</label><textarea className="textarea" rows="5" required minLength={2} maxLength={2000} placeholder={t('Tuliskan informasi yang ingin disampaikan...')} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('Mengirim...') : t('Kirim ke semua pengguna aktif')}</button>
        </form>
        <div className="panel">
          <div className="panel-title">{t('Penerima')}</div>
          <div className="panel-value">{count === null ? '...' : t('{count} pengguna aktif', { count })}</div>
          <p className="muted mt-16">{t('Notifikasi akan dikirim ke seluruh akun pemilik warung dengan status aktif.')}</p>
        </div>
      </div>
    </>
  );
}
