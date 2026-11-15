import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { dateTime } from '../../utils/format';

const NEW_USER = { name: '', email: '', phone: '', role: 'user', store_name: '', password: '' };

export default function Pengguna() {
  const { user: me } = useAuth();
  const [filter, setFilter] = useState({ role: '', status: '' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(NEW_USER);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const { data, error, loading, reload } = useFetch(() => adminApi.users({ role: filter.role || undefined, status: filter.status || undefined }), [filter.role, filter.status]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const run = async (fn, okText) => {
    try { const r = await fn(); setMsg({ type: 'success', text: okText(r) }); reload(); return true; } catch (e) { setMsg({ type: 'danger', text: errorMessage(e) }); return false; }
  };

  const create = async (e) => {
    e.preventDefault();
    const body = { ...form };
    if (!body.password) delete body.password;
    const ok = await run(() => adminApi.createUser(body), (r) => (r.temporary_password ? `Akun dibuat. Password sementara: ${r.temporary_password} (catat, hanya tampil sekali).` : 'Akun dibuat.'));
    if (ok) { setForm(NEW_USER); setShowForm(false); }
  };

  const reset = (u) => window.confirm(`Atur ulang password ${u.email}?`) && run(() => adminApi.resetPassword(u.id), (r) => `Password sementara untuk ${u.email}: ${r.temporary_password} (catat, hanya tampil sekali).`);
  const toggleStatus = (u) => run(() => adminApi.updateUser(u.id, { status: u.status === 'active' ? 'disabled' : 'active' }), () => `Status ${u.email} diubah.`);
  const toggleRole = (u) => window.confirm(`Ubah role ${u.email} menjadi ${u.role === 'admin' ? 'user' : 'admin'}? Sesinya akan keluar.`) && run(() => adminApi.updateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' }), () => `Role ${u.email} diubah.`);

  return (
    <>
      <PageHeader title="Pengguna" subtitle="Kelola akun admin dan pemilik warung">
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Tutup' : '+ Akun Baru'}</button>
      </PageHeader>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      {showForm && (
        <form className="card card-body mb-3" onSubmit={create}>
          <div className="row g-2">
            <div className="col-md-4"><label className="form-label">Nama</label><input className="form-control" required value={form.name} onChange={set('name')} /></div>
            <div className="col-md-4"><label className="form-label">Email</label><input type="email" className="form-control" required value={form.email} onChange={set('email')} /></div>
            <div className="col-md-4"><label className="form-label">Telepon</label><input className="form-control" value={form.phone} onChange={set('phone')} /></div>
            <div className="col-md-3"><label className="form-label">Role</label><select className="form-select" value={form.role} onChange={set('role')}><option value="user">User</option><option value="admin">Admin</option></select></div>
            <div className="col-md-4"><label className="form-label">Nama toko</label><input className="form-control" disabled={form.role === 'admin'} value={form.store_name} onChange={set('store_name')} /></div>
            <div className="col-md-5"><label className="form-label">Password (kosong = dibuat otomatis)</label><input type="password" className="form-control" value={form.password} onChange={set('password')} /></div>
          </div>
          <div className="mt-3"><button className="btn btn-success">Buat Akun</button></div>
        </form>
      )}

      <div className="row g-2 mb-3">
        <div className="col-6 col-md-3"><select className="form-select" value={filter.role} onChange={(e) => setFilter({ ...filter, role: e.target.value })}><option value="">Semua role</option><option value="admin">Admin</option><option value="user">User</option></select></div>
        <div className="col-6 col-md-3"><select className="form-select" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}><option value="">Semua status</option><option value="active">Aktif</option><option value="disabled">Nonaktif</option></select></div>
      </div>

      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead><tr><th>Nama</th><th>Email</th><th>Role</th><th>Status</th><th>Login terakhir</th><th /></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td><td>{u.email}</td>
                  <td><span className={`badge text-bg-${u.role === 'admin' ? 'primary' : 'secondary'}`}>{u.role}</span></td>
                  <td><span className={`badge text-bg-${u.status === 'active' ? 'success' : 'danger'}`}>{u.status === 'active' ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td>{dateTime(u.last_login_at)}</td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-outline-warning btn-sm me-1" onClick={() => reset(u)}>Reset password</button>
                    {u.id !== me.id && <>
                      <button className="btn btn-outline-secondary btn-sm me-1" onClick={() => toggleStatus(u)}>{u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}</button>
                      <button className="btn btn-outline-primary btn-sm" onClick={() => toggleRole(u)}>Jadikan {u.role === 'admin' ? 'User' : 'Admin'}</button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
