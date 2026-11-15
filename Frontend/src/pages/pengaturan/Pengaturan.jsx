import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi, errorMessage, profileApi } from '../../services/api';
import Alert from '../../components/Alert';
import PageHeader from '../../components/PageHeader';

/** Bungkus form: kirim, tampilkan hasil. */
function useSubmit(action) {
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const run = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { setMsg({ type: 'success', text: await action() }); } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); } finally { setBusy(false); }
  };
  return { msg, busy, run, clear: () => setMsg((m) => ({ ...m, text: '' })) };
}

function Field({ label, children }) {
  return <div className="mb-3"><label className="form-label">{label}</label>{children}</div>;
}

function ProfilTab() {
  const { user, refresh } = useAuth();
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '', address: user.address || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.update(f); await refresh(); return 'Profil disimpan.'; });
  return (
    <form onSubmit={run}>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Field label="Nama"><input className="form-control" required value={f.name} onChange={set('name')} /></Field>
      <Field label="Email"><input type="email" className="form-control" required value={f.email} onChange={set('email')} /></Field>
      <Field label="Telepon"><input className="form-control" value={f.phone} onChange={set('phone')} /></Field>
      <Field label="Alamat"><textarea className="form-control" rows="2" value={f.address} onChange={set('address')} /></Field>
      <button className="btn btn-primary" disabled={busy}>Simpan</button>
    </form>
  );
}

function TokoTab() {
  const { store, refresh } = useAuth();
  const [f, setF] = useState({ name: store?.name || '', open_time: (store?.open_time || '08:00').slice(0, 5), close_time: (store?.close_time || '21:00').slice(0, 5), address: store?.address || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.updateStore(f); await refresh(); return 'Data toko disimpan.'; });
  return (
    <form onSubmit={run}>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Field label="Nama toko"><input className="form-control" required value={f.name} onChange={set('name')} /></Field>
      <div className="row g-2">
        <div className="col-6"><Field label="Jam buka"><input type="time" className="form-control" required value={f.open_time} onChange={set('open_time')} /></Field></div>
        <div className="col-6"><Field label="Jam tutup"><input type="time" className="form-control" required value={f.close_time} onChange={set('close_time')} /></Field></div>
      </div>
      <Field label="Alamat toko"><textarea className="form-control" rows="2" value={f.address} onChange={set('address')} /></Field>
      <button className="btn btn-primary" disabled={busy}>Simpan</button>
    </form>
  );
}

const TOGGLES = [
  ['notif_orders', 'Notifikasi pesanan'], ['notif_hpp', 'Notifikasi perubahan HPP'], ['notif_weekly', 'Ringkasan mingguan'],
  ['notif_promo', 'Info promo'], ['dark_mode', 'Mode gelap'], ['animations', 'Animasi'], ['click_sound', 'Suara klik'],
];

function PreferensiTab() {
  const { settings, refresh } = useAuth();
  const [f, setF] = useState({ ...Object.fromEntries(TOGGLES.map(([k]) => [k, Boolean(settings?.[k])])), language: settings?.language || 'id' });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.updateSettings(f); await refresh(); return 'Preferensi disimpan.'; });
  return (
    <form onSubmit={run}>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      {TOGGLES.map(([k, label]) => (
        <div className="form-check form-switch mb-2" key={k}>
          <input className="form-check-input" type="checkbox" id={k} checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
          <label className="form-check-label" htmlFor={k}>{label}</label>
        </div>
      ))}
      <Field label="Bahasa">
        <select className="form-select w-auto" value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>
          <option value="id">Indonesia</option><option value="en">English</option>
        </select>
      </Field>
      <button className="btn btn-primary" disabled={busy}>Simpan</button>
    </form>
  );
}

function PasswordTab() {
  const { refresh } = useAuth();
  const [f, setF] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { msg, busy, run, clear } = useSubmit(async () => {
    await authApi.changePassword(f);
    setF({ current_password: '', new_password: '', confirm_password: '' });
    await refresh();
    return 'Password diganti. Sesi di perangkat lain keluar otomatis.';
  });
  return (
    <form onSubmit={run}>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Field label="Password saat ini"><input type="password" className="form-control" required value={f.current_password} onChange={set('current_password')} /></Field>
      <Field label="Password baru"><input type="password" className="form-control" required minLength={8} value={f.new_password} onChange={set('new_password')} /><div className="form-text">Minimal 8 karakter, berisi huruf dan angka.</div></Field>
      <Field label="Ulangi password baru"><input type="password" className="form-control" required value={f.confirm_password} onChange={set('confirm_password')} /></Field>
      <button className="btn btn-primary" disabled={busy}>Ganti Password</button>
    </form>
  );
}

export default function Pengaturan() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = [['profil', 'Profil', ProfilTab], ...(user.role === 'user' ? [['toko', 'Toko', TokoTab]] : []), ['preferensi', 'Preferensi', PreferensiTab], ['password', 'Password', PasswordTab]];
  const current = tabs.find(([k]) => k === params.get('tab')) || tabs[0];
  const Active = current[2];

  return (
    <>
      <PageHeader title="Pengaturan" subtitle="Akun, toko, dan preferensi" />
      <ul className="nav nav-tabs mb-3">
        {tabs.map(([k, label]) => (
          <li className="nav-item" key={k}>
            <button className={`nav-link${current[0] === k ? ' active' : ''}`} onClick={() => setParams({ tab: k })}>{label}</button>
          </li>
        ))}
      </ul>
      <div style={{ maxWidth: 560 }}><Active key={current[0]} /></div>
    </>
  );
}
