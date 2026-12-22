import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { useDialog } from '../../context/DialogContext';
import ProductIcon from '../../components/ProductIcon';

const SORTS = [['newest', 'Terbaru'], ['name', 'Nama'], ['margin_desc', 'Margin tertinggi'], ['margin_asc', 'Margin terendah'], ['best_selling', 'Terlaris']];

export default function ProdukList() {
  const t = useT();
  const { confirm, prompt } = useDialog();
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');
  const [params] = useSearchParams();
  useEffect(() => { // tautan dari kolom cari header: /produk?kategori=ID atau /produk?q=kata
    const k = params.get('kategori'); const s = params.get('q');
    if (k !== null || s !== null) { setCategory(k || ''); setSearch(s || ''); setPage(1); }
  }, [params]);

  const { data: categories } = useFetch(() => categoryApi.list(), []);
  const { data, error, loading, reload } = useFetch(
    () => productApi.list({ q: q || undefined, category_id: category || undefined, sort, page, limit: 10 }),
    [q, category, sort, page],
  );

  const remove = async (p) => {
    if (!(await confirm(t('Hapus produk "{name}"? Riwayat penjualan tetap tersimpan.', { name: p.name }), { title: t('Hapus produk'), danger: true }))) return;
    try { await productApi.remove(p.id); reload(); } catch (e) { setActionError(errorMessage(e)); }
  };

  const addStock = async (p) => {
    const raw = await prompt(t('Tambah berapa porsi untuk "{name}"? (sisa sekarang: {n})', { name: p.name, n: p.stock }), {
      title: t('Tambah stok'), inputType: 'number', defaultValue: String(p.portions), confirmText: t('Tambah'),
      validate: (v) => (!Number.isInteger(Number(v)) || Number(v) < 1 ? t('Jumlah porsi harus angka bulat minimal 1.') : ''),
    });
    if (raw === null) return;
    const qty = Number(raw);
    try { await productApi.addStock(p.id, qty); setActionError(''); reload(); } catch (e) { setActionError(errorMessage(e)); }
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
              <thead><tr><th>{t('Produk')}</th><th>{t('Kategori')}</th><th className="num">{t('Sisa Porsi')}</th><th className="num">{t('HPP / Porsi')}</th><th className="num">{t('Harga Jual')}</th><th>{t('Margin')}</th><th /></tr></thead>
              <tbody>
                {data.data.length === 0 && <tr><td colSpan="7" className="tbl-empty">{t('Tidak ada produk yang cocok dengan pencarian.')}</td></tr>}
                {data.data.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/produk/${p.id}`} className="strong pi-row"><ProductIcon name={p.emoji} size={17} />{p.name}</Link></td>
                    <td>{p.category?.name || '-'}</td>
                    <td className="num">{p.stock > 0 ? p.stock : <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{t('Habis')}</span>}</td>
                    <td className="num strong">{rupiah(p.hpp_per_portion)}</td>
                    <td className="num strong">{rupiah(p.selling_price)}</td>
                    <td><MarginBadge value={p.margin_percent} showLevel={false} /></td>
                    <td className="num">
                      <RowMenu items={[{ label: t('Tambah stok'), onClick: () => addStock(p) }, { label: t('Lihat detail'), to: `/produk/${p.id}` }, { label: t('Ubah'), to: `/produk/${p.id}/ubah` }, { label: t('Hapus'), danger: true, onClick: () => remove(p) }]} />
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
