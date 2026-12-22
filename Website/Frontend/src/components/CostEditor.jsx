import { newItem } from '../utils/hpp';
import { useT } from '../context/AuthContext';
import Select from './Select';
import Icon from './Icon';

/** Editor daftar bahan dan biaya. items berisi { _k, kind, name, amount }. */
export default function CostEditor({ items, onChange }) {
  const t = useT();
  const set = (key, patch) => onChange(items.map((x) => (x._k === key ? { ...x, ...patch } : x)));
  const remove = (key) => onChange(items.filter((x) => x._k !== key));

  return (
    <div>
      <div className="costs-head"><span>{t('Jenis')}</span><span>{t('Bahan / Biaya')}</span><span>{t('Jumlah biaya')}</span><span /></div>
      {items.length === 0 && <div className="muted mb-16">{t('Belum ada item. Tambahkan bahan atau biaya.')}</div>}
      {items.map((it) => (
        <div className="cost-row" key={it._k}>
          <Select className="select" value={it.kind} onChange={(e) => set(it._k, { kind: e.target.value })}>
            <option value="bahan">{t('Bahan')}</option>
            <option value="biaya">{t('Biaya')}</option>
          </Select>
          <input className="input name" placeholder={t('Nama (mis. Beras 500g)')} value={it.name} onChange={(e) => set(it._k, { name: e.target.value })} />
          <input className="input" type="number" min="0" placeholder="Rp" value={it.amount} onChange={(e) => set(it._k, { amount: e.target.value })} />
          <button type="button" className="icon-btn" onClick={() => remove(it._k)} aria-label={t('Hapus item')}><Icon name="x" size={14} /></button>
        </div>
      ))}
      <div className="flex gap-8 mt-16">
        <button type="button" className="btn btn-soft btn-sm" onClick={() => onChange([...items, newItem('bahan')])}>{t('+ Tambah bahan')}</button>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => onChange([...items, newItem('biaya')])}>{t('+ Tambah biaya')}</button>
      </div>
    </div>
  );
}
