import { useState } from 'react';
import { adminApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import MarginBadge from '../../components/MarginBadge';
import PageHeader from '../../components/PageHeader';
import { rupiah } from '../../utils/format';

export default function SemuaProduk() {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const { data, error, loading } = useFetch(() => adminApi.products({ q: q || undefined }), [q]);

  return (
    <>
      <PageHeader title="Semua Produk" subtitle="Produk dari seluruh pemilik warung (hanya lihat)" />
      <form className="d-flex gap-2 mb-3" style={{ maxWidth: 420 }} onSubmit={(e) => { e.preventDefault(); setQ(input.trim()); }}>
        <input className="form-control" placeholder="Cari nama produk..." value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn btn-outline-secondary">Cari</button>
      </form>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead><tr><th>Produk</th><th>Pemilik</th><th>Kategori</th><th className="text-end">HPP/porsi</th><th className="text-end">Harga jual</th><th>Margin</th></tr></thead>
            <tbody>
              {data.length === 0 && <tr><td colSpan="6" className="text-center text-secondary py-4">Tidak ada produk.</td></tr>}
              {data.map((p) => (
                <tr key={p.id}>
                  <td>{p.emoji} {p.name}</td>
                  <td>{p.User ? `${p.User.name} (${p.User.email})` : '-'}</td>
                  <td>{p.category?.name || '-'}</td>
                  <td className="text-end">{rupiah(p.hpp_per_portion)}</td>
                  <td className="text-end">{rupiah(p.selling_price)}</td>
                  <td><MarginBadge value={p.margin_percent} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
