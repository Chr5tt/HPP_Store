import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth, useT } from '../../context/AuthContext';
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
  const t = useT();
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const base = user.role === 'admin' ? '/admin/produk' : '/produk';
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
      navigate(`${base}/${saved.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (!loaded) return <Loading />;

  return (
    <>
      <PageHeader title={editing ? t('Ubah Produk') : t('Tambah Produk')} backTo={editing ? `${base}/${id}` : base} backLabel={editing ? t('Kembali ke detail produk') : t('Kembali ke daftar produk')} subtitle={t('Lengkapi informasi produk dan komponen biaya produksi.')}>
        <Link className="btn btn-ghost" to={editing ? `${base}/${id}` : base}>{t('Batal')}</Link>
      </PageHeader>
      <Alert>{error}</Alert>
      <form onSubmit={submit}>
        <div className="split">
          <div>
            <div className="card mb-16">
              <div className="card-title mb-16">{t('Informasi produk')}</div>
              <div className="grid grid-emoji">
                <div className="field"><label>{t('Emoji')}</label><input className="input" style={{ textAlign: 'center' }} maxLength={8} value={form.emoji} onChange={set('emoji')} /></div>
                <div className="field"><label>{t('Nama produk')}</label><input className="input" required placeholder={t('Mie Ayam Spesial')} value={form.name} onChange={set('name')} /></div>
                <div className="field">
                  <label>{t('Kategori')}</label>
                  <select className="select" value={form.category_id} onChange={set('category_id')}>
                    <option value="">{t('Tanpa kategori')}</option>
                    {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-3">
                <div className="field"><label>{t('Jumlah porsi')}</label><input type="number" min="1" className="input" required value={form.portions} onChange={set('portions')} /></div>
                <div className="field"><label>{t('Harga jual per porsi (Rp)')}</label><input type="number" min="0" className="input" required placeholder="15000" value={form.selling_price} onChange={set('selling_price')} /></div>
                <div className="field"><label>{t('Target margin (%)')}</label><input type="number" min="0" max="95" className="input" value={form.target_margin} onChange={set('target_margin')} /></div>
              </div>
            </div>
            <div className="card">
              <div className="card-title mb-16">{t('Bahan dan biaya produksi')}</div>
              <CostEditor items={items} onChange={setItems} />
            </div>
          </div>
          <div className="sticky">
            <HppSummary result={result} title={t('Ringkasan HPP')} onUseSuggested={(v) => setForm({ ...form, selling_price: String(v) })} />
            <button className="btn btn-primary btn-block mt-16" disabled={busy}>{busy ? t('Menyimpan...') : t('Simpan Produk')}</button>
            <div className="hint mt-8">{t('Perhitungan diperbarui otomatis.')}</div>
          </div>
        </div>
      </form>
    </>
  );
}
