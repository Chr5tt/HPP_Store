import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useT } from '../../context/AuthContext';
import { adminApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import FilterSelect from '../../components/FilterSelect';
import Icon from '../../components/Icon';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import RowMenu from '../../components/RowMenu';
import TempPasswordModal from '../../components/TempPasswordModal';
import { shortDateTime } from '../../utils/format';
import PasswordInput from '../../components/PasswordInput';
import Select from '../../components/Select';
import { useDialog } from '../../context/DialogContext';

const NEW_USER = { name: '', email: '', phone: '', role: 'user', store_name: '', password: '' };

export default function Pengguna() {
  const t = useT();
  const { confirm, prompt } = useDialog();
  const { user: me } = useAuth();
  const [filter, setFilter] = useState({ q: '', role: '', status: '' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(NEW_USER);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [temp, setTemp] = useState(null);
  const { data, error, loading, reload } = useFetch(() => adminApi.users({ role: filter.role || undefined, status: filter.status || undefined }), [filter.role, filter.status]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const rows = useMemo(() => {
    const q = filter.q.trim().toLowerCase();
    return (data || []).filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [data, filter.q]);

  const run = async (fn, okText) => {
    try { const r = await fn(); setMsg({ type: 'success', text: okText(r) }); reload(); return r; } catch (e) { setMsg({ type: 'danger', text: errorMessage(e) }); return null; }
  };

  const create = async (e) => {
    e.preventDefault();
    const body = { ...form };
    if (!body.password) delete body.password;
    const r = await run(() => adminApi.createUser(body), () => t('Akun dibuat.'));
    if (r) {
      setForm(NEW_USER);
      setShowForm(false);
      if (r.temporary_password) setTemp({ email: r.user.email, password: r.temporary_password });
    }
  };

  const reset = async (u) => {
    if (!(await confirm(t('Atur ulang password {email}? Password sementara baru akan dibuat dan sesi login lamanya berakhir.', { email: u.email }), { title: t('Reset password'), confirmText: t('Reset') }))) return;
    const r = await run(() => adminApi.resetPassword(u.id), () => t('Password {email} diatur ulang.', { email: u.email }));
    if (r) setTemp({ email: u.email, password: r.temporary_password });
  };

  const removeUser = async (u) => {
    const typed = await prompt(t('Hapus akun {email} secara permanen? Semua produk, penjualan, dan data warungnya ikut terhapus dan tidak bisa dikembalikan.\n\nKetik HAPUS untuk melanjutkan.', { email: u.email }), { title: t('Hapus akun permanen'), danger: true, expect: 'HAPUS', placeholder: 'HAPUS', confirmText: t('Hapus akun') });
    if (typed === null) return;
    run(() => adminApi.deleteUser(u.id), () => t('Akun {email} dihapus.', { email: u.email }));
  };

  const actions = (u) => {
    const active = u.status === 'active';
    return [
      { label: t('Lihat profil'), icon: 'eye', to: `/admin/pengguna/${u.id}` },
      { label: t('Ubah data'), icon: 'edit', to: `/admin/pengguna/${u.id}?edit=1` },
      { divider: true },
      { label: t('Reset password'), icon: 'key', onClick: () => reset(u) },
      ...(u.id === me.id ? [] : [
        { label: u.role === 'admin' ? t('Jadikan pemilik warung') : t('Jadikan admin'), icon: 'shield', onClick: async () => (await confirm(t('Ubah role {email} menjadi {role}? Sesinya akan keluar.', { email: u.email, role: u.role === 'admin' ? t('pemilik warung') : 'admin' }))) && run(() => adminApi.updateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' }), () => t('Role {email} diubah.', { email: u.email })) },
        { divider: true },
        { label: active ? t('Nonaktifkan akun') : t('Aktifkan akun'), icon: active ? 'ban' : 'check', danger: active, onClick: () => run(() => adminApi.updateUser(u.id, { status: active ? 'disabled' : 'active' }), () => t(active ? 'Akun {email} dinonaktifkan.' : 'Akun {email} diaktifkan.', { email: u.email })) },
        ...(u.role === 'user' ? [{ label: t('Hapus akun'), icon: 'trash', danger: true, onClick: () => removeUser(u) }] : []),
      ]),
    ];
  };

  return (
    <>
      <PageHeader title={t('Manajemen Pengguna')} subtitle={t('Kelola akun pemilik warung dan hak akses.')}>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>{showForm ? t('Tutup') : t('+ Tambah Pengguna')}</button>
      </PageHeader>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      {showForm && (
        <form className="card mb-24" onSubmit={create}>
          <div className="card-title mb-16">{t('Akun baru')}</div>
          <div className="grid grid-3">
            <div className="field"><label>{t('Nama')}</label><input className="input" required value={form.name} onChange={set('name')} /></div>
            <div className="field"><label>{t('Email')}</label><input type="email" className="input" required value={form.email} onChange={set('email')} /></div>
            <div className="field"><label>{t('Telepon')}</label><input className="input" value={form.phone} onChange={set('phone')} /></div>
            <div className="field"><label>{t('Role')}</label><Select className="select" value={form.role} onChange={set('role')}><option value="user">{t('Pemilik warung')}</option><option value="admin">Admin</option></Select></div>
            <div className="field"><label>{t('Nama toko')}</label><input className="input" disabled={form.role === 'admin'} value={form.store_name} onChange={set('store_name')} /></div>
            <div className="field"><label>{t('Password')}</label><PasswordInput placeholder={t('Kosong = dibuat otomatis')} value={form.password} onChange={set('password')} /></div>
          </div>
          <div className="form-actions"><button className="btn btn-primary">{t('Buat Akun')}</button></div>
        </form>
      )}

      <div className="filter-bar">
        <label className="search"><Icon name="search" size={15} /><input placeholder={t('Cari nama atau email...')} value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} /></label>
        <FilterSelect value={filter.role} onChange={(e) => setFilter({ ...filter, role: e.target.value })} options={[['', t('Semua role')], ['admin', 'Admin'], ['user', t('Pemilik warung')]]} />
        <FilterSelect value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })} options={[['', t('Semua status')], ['active', t('Aktif')], ['disabled', t('Nonaktif')]]} />
      </div>

      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>{t('Nama Pengguna')}</th><th>{t('Email')}</th><th>{t('Role')}</th><th>{t('Status')}</th><th>{t('Login Terakhir')}</th><th /></tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan="6" className="tbl-empty">{t('Tidak ada pengguna.')}</td></tr>}
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td><Link to={`/admin/pengguna/${u.id}`} className="strong">{u.name}</Link></td>
                    <td>{u.email}</td>
                    <td><span className={`pill ${u.role === 'admin' ? 'pill-dark' : 'pill-muted'}`}>{u.role === 'admin' ? 'Admin' : 'User'}</span></td>
                    <td><span className={`pill ${u.status === 'active' ? 'pill-good' : 'pill-low'}`}>{u.status === 'active' ? t('Aktif') : t('Nonaktif')}</span></td>
                    <td className="nowrap">{u.last_login_at ? shortDateTime(u.last_login_at) : t('Belum pernah')}</td>
                    <td className="num"><RowMenu items={actions(u)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {temp && <TempPasswordModal email={temp.email} password={temp.password} onClose={() => setTemp(null)} />}
    </>
  );
}
