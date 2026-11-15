import MarginBadge from './MarginBadge';
import { rupiah } from '../utils/format';

/** Ringkasan hasil perhitungan HPP. result memakai bentuk hasil calcHpp(). */
export default function HppSummary({ result, onUseSuggested }) {
  const row = (label, value) => (
    <div className="d-flex justify-content-between py-1 border-bottom"><span className="text-secondary">{label}</span><strong>{value}</strong></div>
  );
  return (
    <div className="card">
      <div className="card-body">
        <h2 className="h6 mb-3">Hasil perhitungan</h2>
        {row('Total bahan', rupiah(result.totalBahan))}
        {row('Total biaya', rupiah(result.totalBiaya))}
        {row('HPP total', rupiah(result.total))}
        {row('HPP per porsi', rupiah(result.perPortion))}
        {row('Laba per porsi', rupiah(result.profit))}
        <div className="d-flex justify-content-between py-1 border-bottom"><span className="text-secondary">Margin</span><MarginBadge value={result.margin} /></div>
        <div className="d-flex justify-content-between align-items-center pt-2">
          <span className="text-secondary">Saran harga jual</span>
          <span>
            <strong>{rupiah(result.suggested)}</strong>
            {onUseSuggested && result.suggested > 0 && (
              <button type="button" className="btn btn-link btn-sm" onClick={() => onUseSuggested(result.suggested)}>Pakai</button>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
