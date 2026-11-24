import { Link } from 'react-router-dom';
import Icon from './Icon';

/** Tampilan saat belum ada data, dengan satu tombol aksi yang jelas. */
export default function EmptyState({ icon = 'box', title, description, actionLabel, to, onAction }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={26} /></div>
      <div className="empty-title">{title}</div>
      {description && <p className="empty-desc">{description}</p>}
      {actionLabel && (to
        ? <Link to={to} className="btn btn-primary btn-lg"><Icon name="plus" size={16} /> {actionLabel}</Link>
        : <button className="btn btn-primary btn-lg" onClick={onAction}><Icon name="plus" size={16} /> {actionLabel}</button>)}
    </div>
  );
}
