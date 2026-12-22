import { useState } from 'react';
import { adminApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import PageHeader from '../../components/PageHeader';
import { useT } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';
import Select from '../../components/Select';

export default function Broadcast() {
  const t = useT();
  const { confirm } = useDialog();
  const { data: recipients } = useFetch(() => adminApi.users({ role: 'user', status: 'active' }), []);
  const [form, setForm] = useState({ title: '', body: '', kind: 'announcement', user_id: '' });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const count = recipients ? recipients.length : null;
  const direct = form.kind === 'direct';
  const target = direct ? recipients?.find((u) => String(u.id) === String(form.user_id)) : null;

  const submit = async (e) => {
    e.preventDefault();
    if (!(await confirm(direct ? t('Kirim notifikasi ini ke {name}?', { name: target?.name || '' }) : t('Kirim notifikasi ini ke semua pemilik warung aktif?'), { title: t('Kirim broadcast'), confirmText: t('Kirim') }))) return;
    setBusy(true);
    try {
      const r = await adminApi.broadcast({ title: form.title, body: form.body, kind: form.kind, ...(direct ? { user_id: Number(form.user_id) } : {}) });
      setMsg({ type: 'success', text: r.skipped ? t('Terkirim ke {count} pengguna. {skipped} pengguna dilewati karena mematikan "Info promo" di preferensi mereka.', { count: r.sent, skipped: r.skipped }) : t('Terkirim ke {count} pengguna.', { count: r.sent }) });
      setForm({ title: '', body: '', kind: form.kind, user_id: form.user_id });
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
          <div className="field">
            <label>{t('Jenis pesan')}</label>
            <Select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="announcement">{t('Pengumuman (semua pengguna aktif)')}</option>
              <option value="promo">{t('Promo & tips (hanya yang mengaktifkan Info promo)')}</option>
              <option value="direct">{t('Pesan ke satu pengguna')}</option>
            </Select>
          </div>
          {direct && (
            <div className="field">
              <label>{t('Penerima')}</label>
              <Select className="select" required value={String(form.user_id)} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>
                <option value="">{t('Pilih pengguna')}</option>
                {(recipients || []).map((u) => <option key={u.id} value={String(u.id)}>{u.name} ({u.email})</option>)}
              </Select>
            </div>
          )}
          <div className="field"><label>{t('Judul notifikasi')}</label><input className="input" required minLength={2} maxLength={191} placeholder={t('Informasi pemeliharaan sistem')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="field"><label>{t('Isi pesan')}</label><textarea className="textarea" rows="5" required minLength={2} maxLength={2000} placeholder={t('Tuliskan informasi yang ingin disampaikan...')} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('Mengirim...') : direct ? t('Kirim ke pengguna ini') : t('Kirim ke semua pengguna aktif')}</button>
        </form>
        <div className="panel">
          <div className="panel-title">{t('Penerima')}</div>
          <div className="panel-value">{direct ? (target ? target.name : t('Belum dipilih')) : count === null ? '...' : t('{count} pengguna aktif', { count })}</div>
          <p className="muted mt-16">{direct ? (target ? target.email : t('Pilih satu pengguna sebagai penerima pesan.')) : t('Notifikasi akan dikirim ke seluruh akun pemilik warung dengan status aktif.')}</p>
        </div>
      </div>
    </>
  );
}
