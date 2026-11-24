import { Link } from 'react-router-dom';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <span className="brand-logo">W</span>
      <span>
        <div className="brand-name">WarungKu</div>
        <div className="brand-sub">HPP STORE</div>
      </span>
    </Link>
  );
}
