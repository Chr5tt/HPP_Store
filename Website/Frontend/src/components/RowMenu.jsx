import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { useT } from '../context/AuthContext';

/**
 * Menu titik tiga di ujung baris tabel. Dirender di body supaya tidak terpotong tabel.
 * items: [{ label, icon?, to?, onClick?, danger? } | { divider: true }]
 */
export default function RowMenu({ items }) {
  const t = useT();
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);

  const toggle = () => {
    if (pos) { setPos(null); return; }
    const r = btnRef.current.getBoundingClientRect();
    const height = items.reduce((h, it) => h + (it.divider ? 11 : 38), 14);
    const flip = window.innerHeight - r.bottom < height + 8;
    setPos({ top: flip ? Math.max(8, r.top - height - 4) : r.bottom + 4, right: window.innerWidth - r.right });
  };

  useEffect(() => {
    if (!pos) return undefined;
    const close = () => setPos(null);
    const outside = (e) => { if (!popRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) close(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  const render = (it, i) => {
    if (it.divider) return <div key={`d${i}`} className="menu-sep" />;
    const body = <>{it.icon && <Icon name={it.icon} size={15} />}{it.label}</>;
    return it.to
      ? <Link key={it.label} to={it.to} role="menuitem" className="menu-item" onClick={() => setPos(null)}>{body}</Link>
      : <button key={it.label} type="button" role="menuitem" className={`menu-item${it.danger ? ' danger' : ''}`} onClick={() => { setPos(null); it.onClick(); }}>{body}</button>;
  };

  return (
    <>
      <button ref={btnRef} type="button" className="menu-btn" aria-label={t('Aksi')} aria-haspopup="menu" aria-expanded={Boolean(pos)} onClick={toggle}>•••</button>
      {pos && createPortal(
        <div ref={popRef} className="menu-pop" role="menu" style={{ position: 'fixed', top: pos.top, right: pos.right }}>{items.map(render)}</div>,
        document.body,
      )}
    </>
  );
}
