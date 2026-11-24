import { useState } from 'react';
import { errorMessage, productApi, saleApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { dayLabel, rupiah, toLocalInput } from '../../utils/format';
import { useT } from '../../context/AuthContext';

export default function Penjualan() {
  const t = useT();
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
      setMsg({ type: 'success', text: t('Penjualan dicatat.') });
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
      <PageHeader title={t('Penjualan')} subtitle={t('Catat transaksi dan pantau riwayat penjualan.')} />
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <div className="card mb-24">
        {products && list.length === 0 ? (
          <EmptyState icon="box" title={t('Belum ada produk')} description={t('Buat produk dulu supaya penjualan bisa dicatat dan laba dihitung otomatis.')} actionLabel={t('Buat Produk Pertama')} to="/produk/baru" />
        ) : (<>
          <div className="card-title mb-16">{t('Catat penjualan baru')}</div>
          <form className="grid" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) minmax(0,1.5fr) auto', alignItems: 'end' }} onSubmit={submit}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>{t('Pilih produk')}</label>
              <select className="select" required value={form.product_id} onChange={set('product_id')}>
                <option value="">{t('Pilih produk')}</option>
                {list.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name} ({rupiah(p.selling_price)})</option>)}
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}><label>{t('Jumlah')}</label><input type="number" min="1" className="input" required value={form.quantity} onChange={set('quantity')} /></div>
            <div className="field" style={{ marginBottom: 0 }}><label>{t('Tanggal & waktu')}</label><input type="datetime-local" className="input" required value={form.sold_at} onChange={set('sold_at')} /></div>
            <button className="btn btn-primary" disabled={busy}>{t('Catat')}</button>
          </form>
        </>)}
      </div>

      <h2 className="section-title" style={{ marginTop: 0 }}>{t('Riwayat penjualan')}</h2>
      <Alert>{error}</Alert>
      {loading && !sales && <Loading />}
      {sales && (
        <div className="card card-flush" style={{ padding: 8 }}>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>{t('Waktu')}</th><th>{t('Produk')}</th><th className="num">{t('Jumlah')}</th><th className="num">{t('Harga')}</th><th className="num">{t('Omzet')}</th><th className="num">{t('Laba')}</th></tr></thead>
              <tbody>
                {sales.length === 0 && <tr><td colSpan="6" className="tbl-empty">{t('Belum ada penjualan.')}</td></tr>}
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="nowrap">{dayLabel(s.sold_at)}</td>
                    <td className="strong">{s.product?.emoji} {s.product?.name}</td>
                    <td className="num">{s.quantity}</td>
                    <td className="num">{rupiah(s.unit_price)}</td>
                    <td className="num strong">{rupiah(s.quantity * s.unit_price)}</td>
                    <td className="num strong">{rupiah(s.quantity * (s.unit_price - s.unit_hpp))}</td>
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
