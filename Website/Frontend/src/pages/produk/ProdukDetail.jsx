import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth, useT } from '../../context/AuthContext';
import { errorMessage, productApi, saleApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import MarginBadge from '../../components/MarginBadge';
import PageHeader from '../../components/PageHeader';
import { dateOnly, rupiah } from '../../utils/format';
import { useDialog } from '../../context/DialogContext';
import ProductIcon from '../../components/ProductIcon';
import { useToast } from '../../context/ToastContext';

export default function ProdukDetail() {
  const t = useT();
  const { confirm } = useDialog();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const base = isAdmin ? '/admin/produk' : '/produk';
  const { data: p, error, loading } = useFetch(() => productApi.get(id), [id]);
  const toast = useToast();
  useEffect(() => {
    if (!error) return;
    toast.info(t('Produk tidak ditemukan atau sudah dihapus.'));
    navigate(base, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);
  const [qty, setQty] = useState('1');
  const [msg, setMsg] = useState({ type: 'success', text: '' });

  const sell = async (e) => {
    e.preventDefault();
    try {
      await saleApi.create(id, { quantity: Number(qty) });
      setMsg({ type: 'success', text: t('Penjualan {qty} porsi dicatat.', { qty }) });
      setQty('1');
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    }
  };

  const remove = async () => {
    if (!(await confirm(t('Hapus produk "{name}"? Riwayat penjualan tetap tersimpan.', { name: p.name }), { title: t('Hapus produk'), danger: true }))) return;
    try { await productApi.remove(id); navigate(base); } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); }
  };

  if (loading && !p) return <Loading />;
  if (error) return null;
  if (!p) return null;

  return (
    <>
      <PageHeader title={p.name} backTo={base} backLabel={isAdmin ? t('Kembali ke semua produk') : t('Kembali ke daftar produk')} subtitle={t('Detail produk / Terakhir diperbarui {date}', { date: dateOnly(p.updated_at) })}>
        <button className="btn btn-danger" onClick={remove}>{t('Hapus')}</button>
        <Link className="btn btn-primary" to={`${base}/${id}/ubah`}>{t('Edit Produk')}</Link>
      </PageHeader>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <div className="split split-wide mb-24">
        <div className="card">
          <div className="card-title pi-row" style={{ fontSize: 17 }}><span className="pi-badge"><ProductIcon name={p.emoji} size={20} /></span>{p.name}</div>
          <div className="muted mt-8">Kategori: {p.category?.name || t('Tanpa kategori')} • {p.portions} porsi per produksi</div>
          {isAdmin && p.User && (
            <div className="muted mt-8">{t('Pemilik toko:')} <Link to={`/admin/pengguna/${p.User.id}`} className="strong" style={{ textDecoration: 'none' }}>{p.User.name}</Link> ({p.User.email})</div>
          )}
          <div className="green mt-16">{t('Harga jual {price}', { price: rupiah(p.selling_price) })}</div>
          {!isAdmin && (
            <>
              <form className="flex gap-8 mt-16" style={{ maxWidth: 320 }} onSubmit={sell}>
                <input type="number" min="1" className="input" value={qty} onChange={(e) => setQty(e.target.value)} aria-label={t('Jumlah porsi terjual')} />
                <button className="btn btn-soft">{t('Catat penjualan')}</button>
              </form>
              <div className="hint">{t('Harga jual dan HPP saat ini disimpan bersama transaksi.')}</div>
            </>
          )}
        </div>
        <div className="panel">
          <div className="panel-title">{t('HPP per porsi')}</div>
          <div className="panel-value">{rupiah(p.hpp_per_portion)}</div>
          <div className="mt-16 flex items-center gap-8"><span className="muted">{t('Margin')}</span><MarginBadge value={p.margin_percent} /></div>
          <div className="muted mt-8">{t('Laba per porsi {price}', { price: rupiah(p.profit_per_portion) })}</div>
        </div>
      </div>

      <h2 className="section-title" style={{ marginTop: 0 }}>{t('Komponen biaya produksi')}</h2>
      <div className="card card-flush" style={{ padding: 8 }}>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>{t('Jenis')}</th><th>{t('Komponen')}</th><th className="num">{t('Biaya')}</th></tr></thead>
            <tbody>
              {p.items.length === 0 && <tr><td colSpan="3" className="tbl-empty">{t('Belum ada komponen.')}</td></tr>}
              {p.items.map((x) => (
                <tr key={x.id}><td className="strong">{x.kind === 'bahan' ? t('Bahan') : t('Biaya')}</td><td>{x.name}</td><td className="num">{rupiah(x.amount)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <h2 className="section-title">{t('Riwayat perubahan HPP')}</h2>
      <div className="card card-flush" style={{ padding: 8 }}>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>{t('Tanggal')}</th><th className="num">{t('HPP / Porsi')}</th><th className="num">{t('Harga Jual')}</th><th>{t('Margin')}</th></tr></thead>
            <tbody>
              {p.history.map((h) => (
                <tr key={h.id}><td className="strong">{dateOnly(h.created_at)}</td><td className="num">{rupiah(h.hpp_per_portion)}</td><td className="num">{rupiah(h.selling_price)}</td><td><MarginBadge value={h.margin_percent} showLevel={false} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
