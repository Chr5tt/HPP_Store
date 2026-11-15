import { useEffect, useState } from 'react';
import { adminApi, errorMessage, publicApi } from '../../services/api';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';

const CONTACTS = [['whatsapp', 'WhatsApp'], ['email', 'Email'], ['instagram', 'Instagram'], ['website', 'Website']];

export default function AppSettings() {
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
      setMsg({ type: 'success', text: 'Pengaturan disimpan.' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Pengaturan Aplikasi" subtitle="Pendaftaran dan kontak yang tampil ke pengguna" />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      {!form && !msg.text && <Loading />}
      {form && (
        <form style={{ maxWidth: 560 }} onSubmit={submit}>
          <div className="form-check form-switch mb-3">
            <input className="form-check-input" type="checkbox" id="reg" checked={form.registration_open} onChange={(e) => setForm({ ...form, registration_open: e.target.checked })} />
            <label className="form-check-label" htmlFor="reg">Pendaftaran akun baru dibuka</label>
          </div>
          {CONTACTS.map(([k, label]) => (
            <div className="mb-3" key={k}>
              <label className="form-label">{label}</label>
              <input className="form-control" value={form[`contact_${k}`]} onChange={(e) => setForm({ ...form, [`contact_${k}`]: e.target.value })} />
            </div>
          ))}
          <button className="btn btn-primary" disabled={busy}>Simpan</button>
        </form>
      )}
    </>
  );
}
