import { useState } from 'react';
import { adminApi, errorMessage } from '../../services/api';
import Alert from '../../components/Alert';
import PageHeader from '../../components/PageHeader';

export default function Broadcast() {
  const [form, setForm] = useState({ title: '', body: '' });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!window.confirm('Kirim notifikasi ini ke semua pemilik warung aktif?')) return;
    setBusy(true);
    try {
      const r = await adminApi.broadcast(form);
      setMsg({ type: 'success', text: `Terkirim ke ${r.sent} pengguna.` });
      setForm({ title: '', body: '' });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Notifikasi Massal" subtitle="Kirim pesan ke semua pemilik warung aktif" />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <form style={{ maxWidth: 560 }} onSubmit={submit}>
        <div className="mb-3"><label className="form-label">Judul</label><input className="form-control" required minLength={2} maxLength={191} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div className="mb-3"><label className="form-label">Isi pesan</label><textarea className="form-control" rows="4" required minLength={2} maxLength={2000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Mengirim...' : 'Kirim'}</button>
      </form>
    </>
  );
}
