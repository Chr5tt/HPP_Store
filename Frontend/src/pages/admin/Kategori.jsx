import { useState } from 'react';
import { adminApi, categoryApi, errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';

export default function Kategori() {
  const { data, error, loading, reload } = useFetch(() => categoryApi.list(), []);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState({ type: 'success', text: '' });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCategory({ name: name.trim(), sort_order: (data?.length || 0) + 1 });
      setMsg({ type: 'success', text: 'Kategori ditambahkan.' });
      setName('');
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title="Kategori" subtitle="Kategori produk untuk semua pemilik warung" />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <form className="d-flex gap-2 mb-3" style={{ maxWidth: 420 }} onSubmit={submit}>
        <input className="form-control" required minLength={2} placeholder="Nama kategori baru" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary text-nowrap">Tambah</button>
      </form>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      <ul className="list-group" style={{ maxWidth: 420 }}>
        {data?.map((c) => <li className="list-group-item" key={c.id}>{c.name}</li>)}
      </ul>
    </>
  );
}
