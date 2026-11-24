import { Link } from 'react-router-dom';
import Icon from './Icon';

const TINTS = { green: 'tint-green', blue: 'tint-blue', orange: 'tint-orange', purple: 'tint-purple' };

export default function StatCard({ icon, tint = 'green', label, value, hint, to }) {
  const body = (
    <>
      <div className="stat-top">
        <span className={`stat-icon ${TINTS[tint]}`}><Icon name={icon} size={17} /></span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </>
  );
  return to ? <Link to={to} className="card stat">{body}</Link> : <div className="card stat">{body}</div>;
}
