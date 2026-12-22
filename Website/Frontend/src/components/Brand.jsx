import { Link } from 'react-router-dom';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label="WarungKu HPP Store">
      <span className="brand-logo"><img src="/logo.png" alt="" width="40" height="40" /></span>
      <span>
        <div className="brand-name">WarungKu</div>
        <div className="brand-sub">HPP STORE</div>
      </span>
    </Link>
  );
}
