import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorMessage, productApi, saleApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import MarginBadge from '../../components/MarginBadge';
import PageHeader from '../../components/PageHeader';
import { dateTime, rupiah } from '../../utils/format';

export default function ProdukDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: p, error, loading } = useFetch(() => productApi.get(id), [id]);
  const [qty, setQty] = useState('1');
  const [msg, setMsg] = useState({ type: 'success', text: '' });

  const sell = async (e) => {
    e.preventDefault();
    try {
      await saleApi.create(id, { quantity: Number(qty) });
      setMsg({ type: 'success', text: `Penjualan ${qty} porsi dicatat.` });
      setQty('1');
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    }
  };

  const remove = async () => {
    if (!window.confirm(`Hapus produk "${p.name}"?`)) return;
    try { await productApi.remove(id); navigate('/produk'); } catch (err) { setMsg({ type: 'danger', text: errorMessage(err) }); }
  };

  if (loading && !p) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!p) return null;
  const group = (kind) => p.items.filter((x) => x.kind === kind);

  const table = (title, rows) => (
    <div className="card mb-3"><div className="card-body">
      <h2 className="h6">{title}</h2>
      <table className="table table-sm mb-0"><tbody>
        {rows.length === 0 && <tr><td className="text-secondary">Tidak ada.</td></tr>}
        {rows.map((x) => <tr key={x.id}><td>{x.emoji} {x.name}</td><td className="text-end">{rupiah(x.amount)}</td></tr>)}
      </tbody></table>
    </div></div>
  );

  return (
    <>
      <PageHeader title={`${p.emoji || ''} ${p.name}`} subtitle={`${p.category?.name || 'Tanpa kategori'} · ${p.portions} porsi`}>
        <Link className="btn btn-outline-primary" to={`/produk/${id}/ubah`}>Ubah</Link>
        <button className="btn btn-outline-danger" onClick={remove}>Hapus</button>
      </PageHeader>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <div className="row g-3 mb-3">
        {[['HPP per porsi', rupiah(p.hpp_per_portion)], ['Harga jual', rupiah(p.selling_price)], ['Laba per porsi', rupiah(p.profit_per_portion)]].map(([l, v]) => (
          <div className="col-6 col-md-3" key={l}><div className="card"><div className="card-body"><div className="text-secondary small">{l}</div><div className="stat-value">{v}</div></div></div></div>
        ))}
        <div className="col-6 col-md-3"><div className="card"><div className="card-body"><div className="text-secondary small">Margin</div><div className="stat-value"><MarginBadge value={p.margin_percent} /></div></div></div></div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          {table(`Bahan (${rupiah(p.total_bahan)})`, group('bahan'))}
          {table(`Biaya (${rupiah(p.total_biaya)})`, group('biaya'))}
        </div>
        <div className="col-lg-6">
          <div className="card mb-3"><div className="card-body">
            <h2 className="h6">Catat penjualan</h2>
            <form className="d-flex gap-2" onSubmit={sell}>
              <input type="number" min="1" className="form-control" value={qty} onChange={(e) => setQty(e.target.value)} />
              <button className="btn btn-success text-nowrap">Catat</button>
            </form>
            <div className="form-text">Harga jual dan HPP saat ini disimpan bersama transaksi.</div>
          </div></div>
          <div className="card"><div className="card-body">
            <h2 className="h6">Riwayat HPP</h2>
            <div className="table-responsive"><table className="table table-sm mb-0">
              <thead><tr><th>Tanggal</th><th className="text-end">HPP</th><th className="text-end">Harga</th><th>Margin</th></tr></thead>
              <tbody>{p.history.map((h) => (
                <tr key={h.id}><td>{dateTime(h.created_at)}</td><td className="text-end">{rupiah(h.hpp_per_portion)}</td><td className="text-end">{rupiah(h.selling_price)}</td><td><MarginBadge value={h.margin_percent} /></td></tr>
              ))}</tbody>
            </table></div>
          </div></div>
        </div>
      </div>
    </>
  );
}
