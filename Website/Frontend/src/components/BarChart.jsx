import { useT } from '../context/AuthContext';
import { compactRupiah, rupiah } from '../utils/format';

/**
 * Diagram batang dengan angka di atas tiap batang.
 * groups: [{ key, label, bars: [{ value, tone?, name? }] }]
 */
export default function BarChart({ groups, height = 230 }) {
  const t = useT();
  const max = Math.max(1, ...groups.flatMap((g) => g.bars.map((b) => b.value)));
  const dense = groups.length > 12; // 30 hari / 3 bulan: angka di atas batang disembunyikan, label sumbu X dijarangkan
  const step = Math.ceil(groups.length / 8);
  return (
    <>
      <div className={`bars${dense ? ' dense' : ''}`} style={{ height }}>
        {groups.map((g, gi) => (
          <div className="bar-col" key={g.key}>
            <div className="bar-area">
              {g.bars.map((b, i) => (
                <div className="bar-item" key={i}>
                  <span className={`bar-val${b.value === 0 ? ' zero' : ''}`}>{compactRupiah(b.value)}</span>
                  <div className={`bar ${b.tone || ''}`} style={{ height: `${(Math.max(0, b.value) / max) * 80}%` }} title={`${b.name ? `${b.name}: ` : ''}${rupiah(b.value)}`} />
                </div>
              ))}
            </div>
            <div className="bar-label">{!dense || gi % step === 0 || gi === groups.length - 1 ? g.label : '\u00A0'}</div>
          </div>
        ))}
      </div>
      <div className="chart-note">{t('Angka di atas batang dalam rupiah (rb = ribu, jt = juta).')}</div>
    </>
  );
}
