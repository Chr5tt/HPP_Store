import { useState } from 'react';
import { errorMessage, productApi } from '../../services/api';
import Alert from '../../components/Alert';
import CostEditor from '../../components/CostEditor';
import HppSummary from '../../components/HppSummary';
import PageHeader from '../../components/PageHeader';
import { newItem, toPayloadItems } from '../../utils/hpp';

/** Hitung HPP lewat API tanpa menyimpan produk. */
export default function Kalkulator() {
  const [form, setForm] = useState({ portions: '10', selling_price: '', target_margin: '50' });
  const [items, setItems] = useState(() => [newItem('bahan'), newItem('biaya')]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await productApi.calculate({
        portions: Number(form.portions), selling_price: Number(form.selling_price) || 0, target_margin: Number(form.target_margin) || 50,
        items: toPayloadItems(items),
      });
      // Samakan bentuk dengan hasil calcHpp() agar HppSummary bisa dipakai ulang.
      setResult({ totalBahan: r.total_bahan, totalBiaya: r.total_biaya, total: r.hpp_total, perPortion: r.hpp_per_portion, profit: r.profit_per_portion, margin: r.margin_percent, suggested: r.suggested_price });
    } catch (err) {
      setResult(null);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Kalkulator HPP" subtitle="Hitung cepat tanpa menyimpan produk" />
      <Alert>{error}</Alert>
      <form onSubmit={submit}>
        <div className="row g-3">
          <div className="col-lg-7">
            <div className="card mb-3"><div className="card-body"><div className="row g-2">
              <div className="col-4"><label className="form-label">Jumlah porsi</label><input type="number" min="1" className="form-control" required value={form.portions} onChange={set('portions')} /></div>
              <div className="col-4"><label className="form-label">Harga jual (Rp)</label><input type="number" min="0" className="form-control" value={form.selling_price} onChange={set('selling_price')} /></div>
              <div className="col-4"><label className="form-label">Target margin (%)</label><input type="number" min="0" max="95" className="form-control" value={form.target_margin} onChange={set('target_margin')} /></div>
            </div></div></div>
            <div className="card"><div className="card-body">
              <h2 className="h6 mb-3">Bahan dan biaya</h2>
              <CostEditor items={items} onChange={setItems} />
            </div></div>
            <button className="btn btn-primary mt-3" disabled={busy}>{busy ? 'Menghitung...' : 'Hitung HPP'}</button>
          </div>
          <div className="col-lg-5">
            {result ? <HppSummary result={result} /> : <div className="text-secondary">Hasil perhitungan muncul di sini.</div>}
          </div>
        </div>
      </form>
    </>
  );
}
