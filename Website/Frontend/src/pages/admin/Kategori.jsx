import { useState } from 'react';
import { adminApi, categoryApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { useT } from '../../context/AuthContext';

export default function Kategori() {
  const t = useT();
  const { data, error, loading, reload } = useFetch(() => categoryApi.list(), []);
  const [name, setName] = useState('');
  const [order, setOrder] = useState('');
  const [msg, setMsg] = useState({ type: 'success', text: '' });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCategory({ name: name.trim(), sort_order: Number(order) || (data?.length || 0) + 1 });
      setMsg({ type: 'success', text: t('Kategori ditambahkan.') });
      setName('');
      setOrder('');
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title={t('Kategori Produk')} subtitle={t('Atur kategori produk yang digunakan seluruh pengguna.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <Alert>{error}</Alert>
      <div className="split split-wide">
        <div className="card">
          <div className="card-title mb-16">{t('Daftar kategori')}</div>
          {loading && !data && <Loading />}
          {data && (
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>{t('Nama Kategori')}</th><th>{t('Urutan')}</th><th>{t('Status')}</th></tr></thead>
                <tbody>
                  {data.length === 0 && <tr><td colSpan="3" className="tbl-empty">{t('Belum ada kategori.')}</td></tr>}
                  {data.map((c) => (
                    <tr key={c.id}><td className="strong">{c.name}</td><td>{c.sort_order}</td><td><span className={`pill ${c.is_active ? 'pill-good' : 'pill-muted'}`}>{c.is_active ? t('Aktif') : t('Nonaktif')}</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <form className="card" onSubmit={submit} style={{ background: 'var(--head)' }}>
          <div className="card-title mb-16">{t('Tambah kategori')}</div>
          <div className="field"><label>{t('Nama kategori')}</label><input className="input" required minLength={2} placeholder={t('Contoh: Frozen Food')} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label>{t('Urutan')}</label><input type="number" min="0" className="input" placeholder={String((data?.length || 0) + 1)} value={order} onChange={(e) => setOrder(e.target.value)} /></div>
          <button className="btn btn-primary btn-block">{t('Simpan Kategori')}</button>
        </form>
      </div>
    </>
  );
}
