import { Link } from 'react-router-dom';
import { useT } from '../context/AuthContext';
import Icon from './Icon';

export default function PageHeader({ title, subtitle, backTo, backLabel, children }) {
  const t = useT();
  return (
    <div className="page-head">
      <div>
        {backTo && <Link to={backTo} className="back-link"><Icon name="arrow-left" size={15} /> {backLabel ?? t('Kembali')}</Link>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="page-sub">{subtitle}</div>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
