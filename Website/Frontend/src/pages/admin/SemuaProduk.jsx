import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminApi, errorMessage, productApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import FilterSelect from '../../components/FilterSelect';
import Icon from '../../components/Icon';
import Loading from '../../components/Loading';
import MarginBadge from '../../components/MarginBadge';
import PageHeader from '../../components/PageHeader';
import RowMenu from '../../components/RowMenu';
import { rupiah } from '../../utils/format';
import { useT } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';
import ProductIcon from '../../components/ProductIcon';

export default function SemuaProduk() {
  const t = useT();
  const { confirm } = useDialog();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [params] = useSearchParams();
  useEffect(() => {
    const k = params.get('kategori'); const s = params.get('q');
    if (k !== null || s !== null) { setCategory(k || ''); setQ(s || ''); }
  }, [params]);
  const { data, error, loading, reload } = useFetch(() => adminApi.products(), []);

  const categories = useMemo(() => [...new Set((data || []).map((p) => p.category?.name).filter(Boolean))].sort(), [data]);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter((p) => (!category || p.category?.name === category)
      && (!term || p.name.toLowerCase().includes(term) || (p.User?.name || '').toLowerCase().includes(term)));
  }, [data, q, category]);

  const remove = async (p) => {
    if (!(await confirm(t('Hapus produk "{name}" milik {owner}? Riwayat penjualan tetap tersimpan.', { name: p.name, owner: p.User?.name || t('pengguna') }), { title: t('Hapus produk'), danger: true }))) return;
    try {
      await productApi.remove(p.id);
      setMsg({ type: 'success', text: t('Produk "{name}" dihapus.', { name: p.name }) });
      reload();
    } catch (e) {
      setMsg({ type: 'danger', text: errorMessage(e) });
    }
  };

  return (
    <>
      <PageHeader title={t('Semua Produk')} subtitle={t('Lihat, ubah, dan hapus produk dari semua toko.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <div className="filter-bar">
        <label className="search"><Icon name="search" size={15} /><input placeholder={t('Cari nama produk atau toko...')} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <FilterSelect value={category} onChange={(e) => setCategory(e.target.value)} options={[['', t('Semua kategori')], ...categories.map((c) => [c, c])]} />
      </div>
      <Alert>{error}</Alert>
      {loading && !data && <Loading />}
      {data && (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>{t('Produk')}</th><th>{t('Pemilik Toko')}</th><th>{t('Kategori')}</th><th className="num">{t('HPP / Porsi')}</th><th className="num">{t('Harga Jual')}</th><th>{t('Margin')}</th><th /></tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan="7" className="tbl-empty">{t('Tidak ada produk.')}</td></tr>}
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/admin/produk/${p.id}`} className="strong pi-row"><ProductIcon name={p.emoji} size={17} />{p.name}</Link></td>
                    <td>{p.User ? <Link to={`/admin/pengguna/${p.User.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{p.User.name}</Link> : '-'}</td>
                    <td>{p.category?.name || '-'}</td>
                    <td className="num">{rupiah(p.hpp_per_portion)}</td>
                    <td className="num">{rupiah(p.selling_price)}</td>
                    <td><MarginBadge value={p.margin_percent} showLevel={false} /></td>
                    <td className="num">
                      <RowMenu items={[
                        { label: t('Lihat detail'), icon: 'eye', to: `/admin/produk/${p.id}` },
                        { label: t('Ubah produk'), icon: 'edit', to: `/admin/produk/${p.id}/ubah` },
                        { divider: true },
                        { label: t('Hapus produk'), icon: 'trash', danger: true, onClick: () => remove(p) },
                      ]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
