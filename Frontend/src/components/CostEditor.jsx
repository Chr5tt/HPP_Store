import { newItem } from '../utils/hpp';

/** Editor daftar bahan dan biaya. items berisi { _k, kind, name, amount }. */
export default function CostEditor({ items, onChange }) {
  const set = (key, patch) => onChange(items.map((x) => (x._k === key ? { ...x, ...patch } : x)));
  const remove = (key) => onChange(items.filter((x) => x._k !== key));

  return (
    <div>
      {items.length === 0 && <div className="text-secondary small mb-2">Belum ada item. Tambahkan bahan atau biaya.</div>}
      {items.map((it) => (
        <div className="row g-2 mb-2" key={it._k}>
          <div className="col-4 col-md-2">
            <select className="form-select" value={it.kind} onChange={(e) => set(it._k, { kind: e.target.value })}>
              <option value="bahan">Bahan</option>
              <option value="biaya">Biaya</option>
            </select>
          </div>
          <div className="col-8 col-md-5">
            <input className="form-control" placeholder="Nama (mis. Beras 500g)" value={it.name} onChange={(e) => set(it._k, { name: e.target.value })} />
          </div>
          <div className="col-8 col-md-4">
            <input className="form-control" type="number" min="0" placeholder="Nominal (Rp)" value={it.amount} onChange={(e) => set(it._k, { amount: e.target.value })} />
          </div>
          <div className="col-4 col-md-1">
            <button type="button" className="btn btn-outline-danger w-100" onClick={() => remove(it._k)} aria-label="Hapus item">✕</button>
          </div>
        </div>
      ))}
      <div className="d-flex gap-2">
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => onChange([...items, newItem('bahan')])}>+ Bahan</button>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => onChange([...items, newItem('biaya')])}>+ Biaya</button>
      </div>
    </div>
  );
}
