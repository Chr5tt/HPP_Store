import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { categoryApi, errorMessage, productApi } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Alert from '../../components/Alert';
import CostEditor from '../../components/CostEditor';
import HppSummary from '../../components/HppSummary';
import Loading from '../../components/Loading';
import PageHeader from '../../components/PageHeader';
import { calcHpp, fromApiItems, newItem, toPayloadItems } from '../../utils/hpp';

const EMPTY = { name: '', emoji: '🍽️', category_id: '', portions: '1', selling_price: '', target_margin: '50' };

export default function ProdukForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { data: categories } = useFetch(() => categoryApi.list(), []);
  const [form, setForm] = useState(EMPTY);
  const [items, setItems] = useState(() => [newItem('bahan'), newItem('biaya')]);
  const [loaded, setLoaded] = useState(!editing);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    productApi.get(id).then((p) => {
      setForm({ name: p.name, emoji: p.emoji || '', category_id: p.category_id ? String(p.category_id) : '', portions: String(p.portions), selling_price: String(p.selling_price), target_margin: '50' });
      setItems(fromApiItems(p.items));
      setLoaded(true);
    }).catch((e) => { setError(errorMessage(e)); setLoaded(true); });
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const result = useMemo(() => calcHpp({ portions: form.portions, items, sellingPrice: form.selling_price, targetMargin: form.target_margin }), [form, items]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      name: form.name.trim(), emoji: form.emoji, category_id: form.category_id ? Number(form.category_id) : null,
      portions: Number(form.portions), selling_price: Number(form.selling_price) || 0, target_margin: Number(form.target_margin) || 50,
      items: toPayloadItems(items),
    };
    try {
      const saved = editing ? await productApi.update(id, body) : await productApi.create(body);
      navigate(`/produk/${saved.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (!loaded) return <Loading />;

  return (
    <>
      <PageHeader title={editing ? 'Ubah Produk' : 'Produk Baru'} subtitle="Isi bahan dan biaya, HPP dihitung otomatis">
        <Link className="btn btn-outline-secondary" to={editing ? `/produk/${id}` : '/produk'}>Batal</Link>
      </PageHeader>
      <Alert>{error}</Alert>
      <form onSubmit={submit}>
        <div className="row g-3">
          <div className="col-lg-7">
            <div className="card mb-3"><div className="card-body">
              <div className="row g-2">
                <div className="col-3 col-md-2"><label className="form-label">Emoji</label><input className="form-control text-center" maxLength={8} value={form.emoji} onChange={set('emoji')} /></div>
                <div className="col-9 col-md-6"><label className="form-label">Nama produk</label><input className="form-control" required value={form.name} onChange={set('name')} /></div>
                <div className="col-12 col-md-4">
                  <label className="form-label">Kategori</label>
                  <select className="form-select" value={form.category_id} onChange={set('category_id')}>
                    <option value="">Tanpa kategori</option>
                    {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="col-6 col-md-4"><label className="form-label">Jumlah porsi</label><input type="number" min="1" className="form-control" required value={form.portions} onChange={set('portions')} /></div>
                <div className="col-6 col-md-4"><label className="form-label">Harga jual (Rp)</label><input type="number" min="0" className="form-control" required value={form.selling_price} onChange={set('selling_price')} /></div>
                <div className="col-12 col-md-4"><label className="form-label">Target margin (%)</label><input type="number" min="0" max="95" className="form-control" value={form.target_margin} onChange={set('target_margin')} /></div>
              </div>
            </div></div>
            <div className="card"><div className="card-body">
              <h2 className="h6 mb-3">Bahan dan biaya produksi</h2>
              <CostEditor items={items} onChange={setItems} />
            </div></div>
          </div>
          <div className="col-lg-5">
            <HppSummary result={result} onUseSuggested={(v) => setForm({ ...form, selling_price: String(v) })} />
            <button className="btn btn-primary w-100 mt-3" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan Produk'}</button>
          </div>
        </div>
      </form>
    </>
  );
}
