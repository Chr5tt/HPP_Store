import { useState } from 'react';
import { errorMessage, productApi } from '../../services/api';
import Alert from '../../components/Alert';
import CostEditor from '../../components/CostEditor';
import HppSummary from '../../components/HppSummary';
import PageHeader from '../../components/PageHeader';
import { marginLevel, newItem, toPayloadItems } from '../../utils/hpp';
import { useT } from '../../context/AuthContext';

const ZERO = { totalBahan: 0, totalBiaya: 0, total: 0, perPortion: 0, profit: 0, margin: null, suggested: 0 };

/** Hitung HPP lewat API tanpa menyimpan produk. */
export default function Kalkulator() {
  const t = useT();
  const [form, setForm] = useState({ portions: '10', selling_price: '', target_margin: '50' });
  const [items, setItems] = useState(() => [newItem('bahan'), newItem('biaya')]);
  const [result, setResult] = useState(ZERO);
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
      // Samakan bentuk dengan calcHpp() agar HppSummary bisa dipakai ulang.
      setResult({ totalBahan: r.total_bahan, totalBiaya: r.total_biaya, total: r.hpp_total, perPortion: r.hpp_per_portion, profit: r.profit_per_portion, margin: r.margin_percent, level: marginLevel(r.margin_percent), suggested: r.suggested_price });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t('Kalkulator HPP')} subtitle={t('Simulasikan biaya produksi tanpa menyimpan produk.')} />
      <Alert>{error}</Alert>
      <form onSubmit={submit}>
        <div className="split">
          <div className="card">
            <div className="card-title mb-16">{t('Input perhitungan')}</div>
            <div className="grid grid-3">
              <div className="field"><label>{t('Jumlah porsi')}</label><input type="number" min="1" className="input" required value={form.portions} onChange={set('portions')} /></div>
              <div className="field"><label>{t('Harga jual (Rp)')}</label><input type="number" min="0" className="input" placeholder={t('Opsional')} value={form.selling_price} onChange={set('selling_price')} /></div>
              <div className="field"><label>{t('Target margin (%)')}</label><input type="number" min="0" max="95" className="input" value={form.target_margin} onChange={set('target_margin')} /></div>
            </div>
            <div className="card-title mb-16 mt-8" style={{ fontSize: 13 }}>{t('Bahan baku dan biaya produksi')}</div>
            <CostEditor items={items} onChange={setItems} />
          </div>
          <div className="sticky">
            <HppSummary result={result} title={t('Hasil perhitungan')} />
            <button className="btn btn-primary btn-block mt-16" disabled={busy}>{busy ? t('Menghitung...') : t('Hitung HPP')}</button>
          </div>
        </div>
      </form>
    </>
  );
}
