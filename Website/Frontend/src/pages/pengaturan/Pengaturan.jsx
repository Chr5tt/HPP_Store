import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useT } from '../../context/AuthContext';
import { authApi, errorMessage, profileApi } from '../../services/api';
import Alert from '../../components/Alert';
import PageHeader from '../../components/PageHeader';
import Switch from '../../components/Switch';
import PasswordInput from '../../components/PasswordInput';
import Select from '../../components/Select';
import DateField from '../../components/DateField';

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

function Field({ label, children, hint }) {
  return <div className="field"><label>{label}</label>{children}{hint && <div className="hint">{hint}</div>}</div>;
}

function ProfilTab() {
  const t = useT();
  const { user, refresh } = useAuth();
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '', address: user.address || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.update(f); await refresh(); return 'Profil disimpan.'; });
  return (
    <form className="card max-w" onSubmit={run}>
      <div className="card-title">{t('Profil akun')}</div>
      <div className="card-sub">{t('Data pribadi yang tampil di akun Anda.')}</div>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Field label={t('Nama')}><input className="input" required value={f.name} onChange={set('name')} /></Field>
      <Field label={t('Email')}><input type="email" className="input" required value={f.email} onChange={set('email')} /></Field>
      <Field label={t('Telepon')}><input className="input" value={f.phone} onChange={set('phone')} /></Field>
      <Field label={t('Alamat')}><textarea className="textarea" rows="2" value={f.address} onChange={set('address')} /></Field>
      <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{t('Simpan Perubahan')}</button></div>
    </form>
  );
}

function TokoTab() {
  const t = useT();
  const { store, refresh } = useAuth();
  const [f, setF] = useState({ name: store?.name || '', open_time: (store?.open_time || '08:00').slice(0, 5), close_time: (store?.close_time || '21:00').slice(0, 5), address: store?.address || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.updateStore(f); await refresh(); return 'Data toko disimpan.'; });
  return (
    <form className="card max-w" onSubmit={run}>
      <div className="card-title">{t('Data toko')}</div>
      <div className="card-sub">{t('Nama, jam operasional, dan alamat warung Anda.')}</div>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Field label={t('Nama toko')}><input className="input" required value={f.name} onChange={set('name')} /></Field>
      <div className="grid grid-2">
        <Field label={t('Jam buka')}><DateField type="time" required value={f.open_time} onChange={set('open_time')} /></Field>
        <Field label={t('Jam tutup')}><DateField type="time" required value={f.close_time} onChange={set('close_time')} /></Field>
      </div>
      <Field label={t('Alamat toko')}><textarea className="textarea" rows="2" value={f.address} onChange={set('address')} /></Field>
      <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{t('Simpan Perubahan')}</button></div>
    </form>
  );
}

const NOTIF = [['notif_orders', 'Notifikasi pesanan', 'Kabar saat ada penjualan baru.'], ['notif_hpp', 'Perubahan HPP', 'Kabar saat margin produk berubah.'], ['notif_weekly', 'Ringkasan mingguan', 'Rekap performa setiap minggu.'], ['notif_promo', 'Info promo', 'Pengumuman dan tips dari WarungKu.']];
const ADMIN_NOTIF = [['notif_admin_product_new', 'Produk baru', 'Kabar saat pengguna menambahkan produk baru.'], ['notif_admin_product_edit', 'Perubahan produk', 'Kabar saat produk diubah, dihapus, atau stoknya ditambah.'], ['notif_admin_sale', 'Penjualan baru', 'Kabar setiap kali pengguna mencatat penjualan.']];
const DISPLAY = [['animations', 'Animasi', 'Transisi halus antar tampilan.'], ['click_sound', 'Suara klik', 'Bunyi singkat saat menekan tombol.']];

function PreferensiTab() {
  const t = useT();
  const { user, settings, refresh } = useAuth();
  const keys = [...NOTIF, ...ADMIN_NOTIF, ...DISPLAY].map(([k]) => k);
  const [f, setF] = useState({ ...Object.fromEntries(keys.map((k) => [k, Boolean(settings?.[k] ?? k.startsWith('notif_admin_'))])), language: settings?.language || 'id' });
  const { msg, busy, run, clear } = useSubmit(async () => { await profileApi.updateSettings(f); await refresh(); return 'Pengaturan disimpan.'; });
  const group = (rows) => rows.map(([k, label, hint]) => <Switch key={k} id={k} label={t(label)} hint={t(hint)} checked={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />);
  return (
    <form onSubmit={run}>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      {user.role !== 'admin' && <div className="card mb-16"><div className="card-title">{t('Preferensi notifikasi')}</div><div className="card-sub">{t('Pilih notifikasi yang ingin Anda terima.')}</div>{group(NOTIF)}</div>}
      {user.role === 'admin' && <div className="card mb-16"><div className="card-title">{t('Notifikasi admin')}</div><div className="card-sub">{t('Pilih aktivitas pengguna yang ingin Anda terima sebagai notifikasi.')}</div>{group(ADMIN_NOTIF)}</div>}
      <div className="card mb-16"><div className="card-title">{t('Tampilan aplikasi')}</div><div className="card-sub">{t('Sesuaikan tampilan sesuai kenyamanan Anda.')}</div>{group(DISPLAY)}</div>
      <div className="card mb-16">
        <div className="card-title">{t('Bahasa')}</div><div className="card-sub">{t('Pilih bahasa antarmuka aplikasi.')}</div>
        <Field label={t('Bahasa aplikasi')}>
          <Select className="select" style={{ maxWidth: 320 }} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>
            <option value="id">Bahasa Indonesia</option><option value="en">English</option>
          </Select>
        </Field>
      </div>
      <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{t('Simpan Pengaturan')}</button></div>
    </form>
  );
}

function PasswordTab() {
  const t = useT();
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
    <form className="card max-w" onSubmit={run}>
      <div className="card-title">{t('Ganti password')}</div>
      <div className="card-sub">{t('Gunakan password yang kuat dan belum pernah Anda pakai.')}</div>
      <Alert type={msg.type} onClose={clear}>{msg.text}</Alert>
      <Field label={t('Password saat ini')}><PasswordInput required value={f.current_password} onChange={set('current_password')} /></Field>
      <Field label={t('Password baru')} hint={t('Minimal 8 karakter, berisi huruf dan angka.')}><PasswordInput required minLength={8} value={f.new_password} onChange={set('new_password')} /></Field>
      <Field label={t('Ulangi password baru')}><PasswordInput required value={f.confirm_password} onChange={set('confirm_password')} /></Field>
      <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{t('Ganti Password')}</button></div>
    </form>
  );
}

export default function Pengaturan() {
  const t = useT();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = [['profil', 'Profil', ProfilTab], ...(user.role === 'user' ? [['toko', 'Toko', TokoTab]] : []), ['preferensi', 'Preferensi', PreferensiTab], ['password', 'Password', PasswordTab]];
  const current = tabs.find(([k]) => k === params.get('tab')) || tabs[0];
  const Active = current[2];

  return (
    <>
      <PageHeader title={t('Pengaturan')} subtitle={t('Atur preferensi akun dan pengalaman aplikasi.')} />
      <div className="tabs" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" className={`tab${current[0] === k ? ' active' : ''}`} onClick={() => setParams({ tab: k })}>{t(label)}</button>
        ))}
      </div>
      <Active key={current[0]} />
    </>
  );
}
