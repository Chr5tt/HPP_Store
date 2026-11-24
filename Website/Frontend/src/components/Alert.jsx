import { useT } from '../context/AuthContext';

export default function Alert({ type = 'danger', children, onClose }) {
  const t = useT();
  if (!children) return null;
  return (
    <div className={`alert alert-${type}`} role="alert">
      <div>{typeof children === 'string' ? t(children) : children}</div>
      {onClose && <button type="button" className="alert-close" aria-label={t('Tutup')} onClick={onClose}>×</button>}
    </div>
  );
}
