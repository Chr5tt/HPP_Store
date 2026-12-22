import { Link } from 'react-router-dom';
import Icon from './Icon';
import { DeltaBadge, Sparkline } from './dash';

const TINTS = { green: 'tint-green', blue: 'tint-blue', orange: 'tint-orange', purple: 'tint-purple' };

/**
 * Kartu ringkasan. delta: persen perubahan vs periode sebelumnya (angka), null = baru, undefined = tidak ditampilkan.
 * deltaText: teks tren bebas (mis. "+2 produk baru"). spark: deret angka untuk garis mini.
 */
export default function StatCard({ icon, tint = 'green', label, value, hint, to, spark, delta, deltaText, action }) {
  const body = (
    <>
      <div className="stat-top">
        <span className={`stat-icon ${TINTS[tint]}`}><Icon name={icon} size={17} /></span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {(delta !== undefined || deltaText || spark) && (
        <div className="stat-foot">
          <span>{deltaText ? <span className="delta up"><Icon name="trendup" size={13} />{deltaText}</span> : delta !== undefined ? <DeltaBadge value={delta} /> : null}</span>
          {spark && <Sparkline values={spark} className="stat-spark" />}
        </div>
      )}
      {hint && <div className="stat-hint">{hint}</div>}
      {action && <div className="stat-action">{action}<Icon name="arrowright" size={14} /></div>}
    </>
  );
  const cls = `card stat stat-tinted t-${tint}`;
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
