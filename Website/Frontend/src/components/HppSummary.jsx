import MarginBadge from './MarginBadge';
import { rupiah } from '../utils/format';
import { useT } from '../context/AuthContext';

/** Ringkasan hasil HPP. result memakai bentuk hasil calcHpp(). */
export default function HppSummary({ result, title, onUseSuggested, targetMargin }) {
  const t = useT();
  return (
    <div className="panel">
      <div className="panel-title">{title ?? t('Ringkasan HPP')}</div>
      <div className="sum-row"><span>{t('Total bahan')}</span><b>{rupiah(result.totalBahan)}</b></div>
      <div className="sum-row"><span>{t('Total biaya')}</span><b>{rupiah(result.totalBiaya)}</b></div>
      <div className="sum-total">
        <div className="panel-title" style={{ marginBottom: 4 }}>{t('HPP total')}</div>
        <div className="panel-value">{rupiah(result.total)}</div>
      </div>
      <div className="sum-row"><span>{t('HPP per porsi')}</span><b style={{ fontSize: 16 }}>{rupiah(result.perPortion)}</b></div>
      <div className="sum-row"><span>{t('Laba per porsi')}</span><b>{rupiah(result.profit)}</b></div>
      <div className="sum-row"><span>{t('Margin')}</span><MarginBadge value={result.margin} /></div>
      <div className="sum-row">
        <span>{t('Saran harga jual')}{targetMargin !== undefined && targetMargin !== '' && <small className="sum-hint">{t('margin {n}%', { n: String(targetMargin).replace('.', ',') })}</small>}</span>
        <span>
          <b className="sum-green" style={{ fontSize: 16 }}>{rupiah(result.suggested)}</b>
          {onUseSuggested && result.suggested > 0 && <button type="button" className="link-btn" style={{ marginLeft: 8 }} onClick={() => onUseSuggested(result.suggested)}>{t('Pakai')}</button>}
        </span>
      </div>
    </div>
  );
}
