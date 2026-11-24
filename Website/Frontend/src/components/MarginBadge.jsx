import { marginLevel } from '../utils/hpp';
import { percent } from '../utils/format';

const LABEL = { good: 'Good', fair: 'Fair', low: 'Low', loss: 'Loss' };

/** Badge margin. showLevel menambahkan nama level di belakang persentase. */
export default function MarginBadge({ value, showLevel = true }) {
  const n = value === null || value === undefined ? null : Number(value);
  const level = marginLevel(n);
  if (level === 'unknown') return <span className="pill pill-muted">-</span>;
  return <span className={`pill pill-${level}`}>{percent(n)}{showLevel ? ` · ${LABEL[level]}` : ''}</span>;
}
