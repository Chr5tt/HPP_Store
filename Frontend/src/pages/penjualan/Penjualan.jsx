import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, productApi, saleApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { dateTime, rupiah, toLocalInput } from '../../utils/format';

export default function Penjualan() {
  const { data: products } = useFetch(() => productApi.list({ limit: 100, sort: 'name' }), []);
  const { data: sales, error, loading, reload } = useFetch(() => saleApi.list({ limit: 100 }), []);
  const [form, setForm] = useState({ product_id: '', quantity: '1', sold_at: toLocalInput() });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saleApi.create(form.product_id, { quantity: Number(form.quantity), sold_at: new Date(form.sold_at).toISOString() });
      setMsg({ type: 'success', text: 'Penjualan dicatat.' });
      setForm({ ...form, quantity: '1', sold_at: toLocalInput() });
      reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const list = products?.data || [];

  return (
    <>
      <PageHeader title="Penjualan" subtitle="Catat dan lihat riwayat penjualan" />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <div className="card mb-4"><div className="card-body">
        {products && list.length === 0 ? (
          <div>Belum ada produk. <Link to="/produk/baru">Buat produk dulu</Link>.</div>
        ) : (
          <form className="row g-2 align-items-end" onSubmit={submit}>
            <div className="col-12 col-md-4">
              <label className="form-label">Produk</label>
              <select className="form-select" required value={form.product_id} onChange={set('product_id')}>
                <option value="">Pilih produk</option>
                {list.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name} ({rupiah(p.selling_price)})</option>)}
              </select>
            </div>
            <div className="col-6 col-md-2"><label className="form-label">Jumlah</label><input type="number" min="1" className="form-control" required value={form.quantity} onChange={set('quantity')} /></div>
            <div className="col-6 col-md-4"><label className="form-label">Waktu</label><input type="datetime-local" className="form-control" required value={form.sold_at} onChange={set('sold_at')} /></div>
            <div className="col-12 col-md-2"><button className="btn btn-success w-100" disabled={busy}>Catat</button></div>
          </form>
        )}
      </div></div>

      <Alert>{error}</Alert>
      {loading && !sales && <Loading />}
      {sales && (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead><tr><th>Waktu</th><th>Produk</th><th className="text-end">Jumlah</th><th className="text-end">Harga</th><th className="text-end">Omzet</th><th className="text-end">Laba</th></tr></thead>
            <tbody>
              {sales.length === 0 && <tr><td colSpan="6" className="text-center text-secondary py-4">Belum ada penjualan.</td></tr>}
              {sales.map((s) => (
                <tr key={s.id}>
                  <td>{dateTime(s.sold_at)}</td>
                  <td>{s.product?.emoji} {s.product?.name}</td>
                  <td className="text-end">{s.quantity}</td>
                  <td className="text-end">{rupiah(s.unit_price)}</td>
                  <td className="text-end">{rupiah(s.quantity * s.unit_price)}</td>
                  <td className="text-end">{rupiah(s.quantity * (s.unit_price - s.unit_hpp))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
