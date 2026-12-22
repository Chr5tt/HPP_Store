import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth, useT } from '../../context/AuthContext';
import { adminApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Icon from '../../components/Icon';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import TempPasswordModal from '../../components/TempPasswordModal';
import { dateOnly, num, rupiah, shortDateTime } from '../../utils/format';
import Select from '../../components/Select';
import { useDialog } from '../../context/DialogContext';

export default function PenggunaDetail() {
  const t = useT();
  const { confirm } = useDialog();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useFetch(() => adminApi.user(id), [id]);
  const [editing, setEditing] = useState(params.get('edit') === '1');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [temp, setTemp] = useState(null);
  const [busy, setBusy] = useState(false);

  const u = data?.user;
  const isSelf = u && u.id === me.id;
  useEffect(() => {
    if (u) setForm({ name: u.name, email: u.email, phone: u.phone || '', address: u.address || '', role: u.role, status: u.status });
  }, [u]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const stopEditing = () => { setEditing(false); if (params.get('edit')) setParams({}); };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminApi.updateUser(id, form);
      setMsg({ type: 'success', text: t('Data pengguna disimpan.') });
      stopEditing();
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!(await confirm(t('Atur ulang password {email}? Password sementara baru akan dibuat dan sesi login lamanya berakhir.', { email: u.email }), { title: t('Reset password'), confirmText: t('Reset') }))) return;
    try {
      const r = await adminApi.resetPassword(id);
      setTemp({ email: u.email, password: r.temporary_password });
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    }
  };

  const toggleStatus = async () => {
    const next = u.status === 'active' ? 'disabled' : 'active';
    if (next === 'disabled' && !(await confirm(t('Nonaktifkan akun {email}? Pengguna akan langsung keluar dari semua perangkat.', { email: u.email }), { title: t('Nonaktifkan akun'), danger: true, confirmText: t('Nonaktifkan') }))) return;
    try {
      await adminApi.updateUser(id, { status: next });
      setMsg({ type: 'success', text: next === 'active' ? t('Akun diaktifkan.') : t('Akun dinonaktifkan.') });
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    }
  };

  if (loading && !data) return <Loading />;
  if (error) return <><PageHeader title={t('Profil Pengguna')} backTo="/admin/pengguna" backLabel={t('Kembali ke daftar pengguna')} /><Alert inline>{error}</Alert></>;
  if (!u || !form) return null;
  const { store, stats } = data;
  const active = u.status === 'active';

  return (
    <>
      <PageHeader title={u.name} subtitle={t('Profil pengguna')} backTo="/admin/pengguna" backLabel={t('Kembali ke daftar pengguna')}>
        {!editing && <button className="btn btn-primary" onClick={() => setEditing(true)}><Icon name="edit" size={15} /> {t('Ubah Data')}</button>}
        <button className="btn btn-ghost" onClick={reset}><Icon name="key" size={15} /> {t('Reset Password')}</button>
        {!isSelf && <button className={`btn ${active ? 'btn-danger' : 'btn-soft'}`} onClick={toggleStatus}><Icon name={active ? 'ban' : 'check'} size={15} /> {active ? t('Nonaktifkan') : t('Aktifkan')}</button>}
      </PageHeader>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <div className="split split-wide">
        <div className="card">
          <div className="profile-head">
            <span className="avatar avatar-lg">{u.name.charAt(0).toUpperCase()}</span>
            <div>
              <div className="card-title" style={{ fontSize: 17 }}>{u.name}</div>
              <div className="flex gap-8 mt-8">
                <span className={`pill ${u.role === 'admin' ? 'pill-dark' : 'pill-muted'}`}>{u.role === 'admin' ? 'Admin' : t('Pemilik warung')}</span>
                <span className={`pill ${active ? 'pill-good' : 'pill-low'}`}>{active ? t('Aktif') : t('Nonaktif')}</span>
              </div>
            </div>
          </div>

          {editing ? (
            <form onSubmit={save}>
              <div className="grid grid-2">
                <div className="field"><label>{t('Nama')}</label><input className="input" required value={form.name} onChange={set('name')} /></div>
                <div className="field"><label>{t('Email')}</label><input type="email" className="input" required value={form.email} onChange={set('email')} /></div>
                <div className="field"><label>{t('Telepon')}</label><input className="input" value={form.phone} onChange={set('phone')} /></div>
                <div className="field">
                  <label>{t('Role')}</label>
                  <Select className="select" value={form.role} onChange={set('role')} disabled={isSelf}><option value="user">{t('Pemilik warung')}</option><option value="admin">Admin</option></Select>
                  {isSelf && <div className="hint">{t('Anda tidak dapat mengubah role akun sendiri.')}</div>}
                </div>
              </div>
              <div className="field"><label>{t('Alamat')}</label><textarea className="textarea" rows="2" value={form.address} onChange={set('address')} /></div>
              <div className="field" style={{ maxWidth: 260 }}>
                <label>{t('Status akun')}</label>
                <Select className="select" value={form.status} onChange={set('status')} disabled={isSelf}><option value="active">{t('Aktif')}</option><option value="disabled">{t('Nonaktif')}</option></Select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={async () => { if (!(await confirm(t('Batalkan perubahan data pengguna? Perubahan yang belum disimpan akan hilang.'), { title: t('Batalkan perubahan'), danger: true, confirmText: t('Ya, batalkan'), cancelText: t('Lanjutkan mengisi') }))) return; setForm({ name: u.name, email: u.email, phone: u.phone || '', address: u.address || '', role: u.role, status: u.status }); stopEditing(); }}>{t('Batal')}</button>
                <button className="btn btn-primary" disabled={busy}>{busy ? t('Menyimpan...') : t('Simpan Perubahan')}</button>
              </div>
            </form>
          ) : (
            <dl className="dl">
              <dt>{t('Email')}</dt><dd>{u.email}</dd>
              <dt>{t('Telepon')}</dt><dd>{u.phone || '-'}</dd>
              <dt>{t('Alamat')}</dt><dd>{u.address || '-'}</dd>
              <dt>{t('Bergabung')}</dt><dd>{dateOnly(u.created_at)}</dd>
              <dt>{t('Login terakhir')}</dt><dd>{u.last_login_at ? shortDateTime(u.last_login_at) : t('Belum pernah')}</dd>
              <dt>{t('Password')}</dt><dd>{u.must_change_password ? t('Sementara, belum diganti') : t('Sudah diatur pengguna')}</dd>
            </dl>
          )}
        </div>

        <div>
          {u.role === 'user' && (
            <>
              <div className="grid grid-2 mb-16">
                <div className="card"><div className="stat-label">{t('Produk')}</div><div className="stat-value">{stats.products}</div></div>
                <div className="card"><div className="stat-label">{t('Unit terjual')}</div><div className="stat-value">{num(stats.units)}</div></div>
              </div>
              <div className="card mb-16"><div className="stat-label">{t('Total omzet')}</div><div className="stat-value">{rupiah(stats.revenue)}</div></div>
              <div className="panel">
                <div className="panel-title">{t('Toko')}</div>
                {store ? (
                  <>
                    <div className="strong" style={{ fontSize: 15 }}>{store.name}</div>
                    <div className="muted mt-8">{t('Buka {open} - {close}', { open: String(store.open_time).slice(0, 5), close: String(store.close_time).slice(0, 5) })}</div>
                    <div className="muted">{store.address || t('Alamat belum diisi')}</div>
                    <Link to="/admin/produk" className="link-btn" style={{ display: 'inline-block', marginTop: 14, textDecoration: 'none' }}>{t('Lihat semua produk')}</Link>
                  </>
                ) : <div className="muted">{t('Belum ada data toko.')}</div>}
              </div>
            </>
          )}
          {u.role === 'admin' && <div className="panel"><div className="panel-title">{t('Administrator')}</div><div className="muted">{t('Akun admin tidak memiliki toko atau penjualan.')}</div></div>}
        </div>
      </div>
      {temp && <TempPasswordModal email={temp.email} password={temp.password} onClose={() => setTemp(null)} />}
    </>
  );
}
