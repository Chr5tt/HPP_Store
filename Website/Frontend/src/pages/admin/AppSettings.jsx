import { useEffect, useState } from 'react';
import { adminApi, errorMessage, publicApi } from '../../services/api';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import Switch from '../../components/Switch';
import { useT } from '../../context/AuthContext';

const CONTACTS = [['whatsapp', 'WhatsApp', '+62 812-xxxx-xxxx'], ['email', 'Email', 'support@hppstore.com'], ['instagram', 'Instagram', '@warungku.hpp'], ['website', 'Website', 'https://hppstore.com']];

export default function AppSettings() {
  const t = useT();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    publicApi.config()
      .then((c) => setForm({ registration_open: c.registration_open, ...Object.fromEntries(CONTACTS.map(([k]) => [`contact_${k}`, c.contact[k] || ''])) }))
      .catch((e) => setMsg({ type: 'danger', text: errorMessage(e) }));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminApi.updateAppSettings(form);
      setMsg({ type: 'success', text: t('Pengaturan disimpan.') });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t('Pengaturan Aplikasi')} subtitle={t('Kelola konfigurasi umum dan informasi kontak aplikasi.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      {!form && !msg.text && <Loading />}
      {form && (
        <form className="card" onSubmit={submit}>
          <div className="card-title">{t('Pendaftaran pengguna')}</div>
          <Switch id="reg" label={t('Izinkan pemilik warung membuat akun baru')} checked={form.registration_open} onChange={(v) => setForm({ ...form, registration_open: v })} />
          <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '20px 0' }} />
          <div className="card-title mb-16">{t('Informasi kontak')}</div>
          <div className="grid grid-2">
            {CONTACTS.map(([k, label, ph]) => (
              <div className="field" key={k}><label>{label}</label><input className="input" placeholder={ph} value={form[`contact_${k}`]} onChange={(e) => setForm({ ...form, [`contact_${k}`]: e.target.value })} /></div>
            ))}
          </div>
          <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{t('Simpan Perubahan')}</button></div>
        </form>
      )}
    </>
  );
}
