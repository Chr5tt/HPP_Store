import { marginLevel } from '../utils/hpp';
import { percent } from '../utils/format';

const COLORS = { good: 'success', fair: 'info', low: 'warning', loss: 'danger', unknown: 'secondary' };

export default function MarginBadge({ value }) {
  const n = value === null || value === undefined ? null : Number(value);
  return <span className={`badge text-bg-${COLORS[marginLevel(n)]}`}>{percent(n)}</span>;
}
