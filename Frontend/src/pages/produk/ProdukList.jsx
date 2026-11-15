import { useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryApi, errorMessage, productApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import MarginBadge from '../../components/MarginBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import { rupiah } from '../../utils/format';

const SORTS = [
  ['newest', 'Terbaru'], ['name', 'Nama'], ['margin_desc', 'Margin tertinggi'], ['margin_asc', 'Margin terendah'], ['best_selling', 'Terlaris'],
];

export default function ProdukList() {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');

  const { data: categories } = useFetch(() => categoryApi.list(), []);
  const { data, error, loading, reload } = useFetch(
    () => productApi.list({ q: q || undefined, category_id: category || undefined, sort, page, limit: 12 }),
    [q, category, sort, page],
  );

  const remove = async (p) => {
    if (!window.confirm(`Hapus produk "${p.name}"? Riwayat penjualan tetap tersimpan.`)) return;
    try { await productApi.remove(p.id); reload(); } catch (e) { setActionError(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Produk" subtitle="Daftar produk dan HPP per porsi">
        <Link className="btn btn-primary" to="/produk/baru">+ Produk Baru</Link>
      </PageHeader>

      <form className="row g-2 mb-3" onSubmit={(e) => { e.preventDefault(); setPage(1); setQ(search.trim()); }}>
        <div className="col-12 col-md-5"><input className="form-control" placeholder="Cari nama produk..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="col-6 col-md-3">
          <select className="form-select" value={category} onChange={(e) => { setPage(1); setCategory(e.target.value); }}>
            <option value="">Semua kategori</option>
            {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-3">
          <select className="form-select" value={sort} onChange={(e) => { setPage(1); setSort(e.target.value); }}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="col-12 col-md-1"><button className="btn btn-outline-secondary w-100">Cari</button></div>
      </form>

      <Alert>{error || actionError}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead><tr><th>Produk</th><th>Kategori</th><th className="text-end">Porsi</th><th className="text-end">HPP/porsi</th><th className="text-end">Harga jual</th><th>Margin</th><th /></tr></thead>
              <tbody>
                {data.data.length === 0 && <tr><td colSpan="7" className="text-center text-secondary py-4">Belum ada produk.</td></tr>}
                {data.data.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/produk/${p.id}`} className="text-decoration-none">{p.emoji} {p.name}</Link></td>
                    <td>{p.category?.name || '-'}</td>
                    <td className="text-end">{p.portions}</td>
                    <td className="text-end">{rupiah(p.hpp_per_portion)}</td>
                    <td className="text-end">{rupiah(p.selling_price)}</td>
                    <td><MarginBadge value={p.margin_percent} /></td>
                    <td className="text-end text-nowrap">
                      <Link className="btn btn-outline-primary btn-sm me-1" to={`/produk/${p.id}/ubah`}>Ubah</Link>
                      <button className="btn btn-outline-danger btn-sm" onClick={() => remove(p)}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={setPage} />
        </>
      )}
    </>
  );
}
