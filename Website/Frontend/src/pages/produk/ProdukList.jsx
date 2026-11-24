import { useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryApi, errorMessage, productApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useDebounced from '../../hooks/useDebounced';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import FilterSelect from '../../components/FilterSelect';
import Icon from '../../components/Icon';
import Loading from '../../components/Loading';
import MarginBadge from '../../components/MarginBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import RowMenu from '../../components/RowMenu';
import { rupiah } from '../../utils/format';
import { useT } from '../../context/AuthContext';

const SORTS = [['newest', 'Terbaru'], ['name', 'Nama'], ['margin_desc', 'Margin tertinggi'], ['margin_asc', 'Margin terendah'], ['best_selling', 'Terlaris']];

export default function ProdukList() {
  const t = useT();
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');

  const { data: categories } = useFetch(() => categoryApi.list(), []);
  const { data, error, loading, reload } = useFetch(
    () => productApi.list({ q: q || undefined, category_id: category || undefined, sort, page, limit: 10 }),
    [q, category, sort, page],
  );

  const remove = async (p) => {
    if (!window.confirm(t('Hapus produk "{name}"? Riwayat penjualan tetap tersimpan.', { name: p.name }))) return;
    try { await productApi.remove(p.id); reload(); } catch (e) { setActionError(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title={t('Produk')} subtitle={t('Kelola produk, bahan, biaya, dan harga jual.')}>
        <Link className="btn btn-primary" to="/produk/baru">{t('+ Produk Baru')}</Link>
      </PageHeader>

      <div className="filter-bar">
        <label className="search"><Icon name="search" size={15} /><input placeholder={t('Cari nama produk...')} value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} /></label>
        <FilterSelect
          value={category}
          onChange={(e) => { setPage(1); setCategory(e.target.value); }}
          options={[['', t('Semua kategori')], ...(categories || []).map((c) => [String(c.id), c.name])]}
        />
        <FilterSelect
          value={sort}
          onChange={(e) => { setPage(1); setSort(e.target.value); }}
          options={SORTS.map(([v, l]) => [v, t('Urutkan: {label}', { label: t(l) })])}
        />
      </div>

      <Alert>{error || actionError}</Alert>
      {loading && !data && <Loading />}
      {data && data.meta.total === 0 && !q && !category && (
        <div className="card"><EmptyState icon="box" title={t('Belum ada produk')} description={t('Tekan tombol + Produk Baru di kanan atas untuk menambahkan produk pertama. HPP dan margin dihitung otomatis dari bahan dan biaya.')} /></div>
      )}
      {data && !(data.meta.total === 0 && !q && !category) && (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>{t('Produk')}</th><th>{t('Kategori')}</th><th className="num">{t('Porsi')}</th><th className="num">{t('HPP / Porsi')}</th><th className="num">{t('Harga Jual')}</th><th>{t('Margin')}</th><th /></tr></thead>
              <tbody>
                {data.data.length === 0 && <tr><td colSpan="7" className="tbl-empty">{t('Tidak ada produk yang cocok dengan pencarian.')}</td></tr>}
                {data.data.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/produk/${p.id}`} className="strong">{p.emoji} {p.name}</Link></td>
                    <td>{p.category?.name || '-'}</td>
                    <td className="num">{p.portions}</td>
                    <td className="num strong">{rupiah(p.hpp_per_portion)}</td>
                    <td className="num strong">{rupiah(p.selling_price)}</td>
                    <td><MarginBadge value={p.margin_percent} showLevel={false} /></td>
                    <td className="num">
                      <RowMenu items={[{ label: t('Lihat detail'), to: `/produk/${p.id}` }, { label: t('Ubah'), to: `/produk/${p.id}/ubah` }, { label: t('Hapus'), danger: true, onClick: () => remove(p) }]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={setPage} noun="produk" />
        </div>
      )}
    </>
  );
}
