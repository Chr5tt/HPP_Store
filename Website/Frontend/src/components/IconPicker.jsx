import { useEffect, useRef, useState } from 'react';
import { useT } from '../context/AuthContext';
import { ICON_GROUPS } from './productIcons';
import ProductIcon, { resolveIcon } from './ProductIcon';

const groupOf = (key) => ICON_GROUPS.find((g) => g.icons.some((i) => i.key === key))?.id || ICON_GROUPS[0].id;
const groupByCategory = (name) => {
  const n = String(name || '').toLowerCase();
  return ICON_GROUPS.find((g) => n && (n.includes(g.short.toLowerCase()) || g.label.toLowerCase().includes(n)))?.id;
};

/** Pemilih ikon produk, dikelompokkan per kategori. Otomatis membuka tab sesuai kategori yang dipilih. */
export default function IconPicker({ value, onChange, categoryName }) {
  const t = useT();
  const current = resolveIcon(value);
  const [tab, setTab] = useState(() => groupOf(current));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const g = groupByCategory(categoryName);
    if (g) setTab(g);
  }, [categoryName]);

  const group = ICON_GROUPS.find((g) => g.id === tab) || ICON_GROUPS[0];
  const currentLabel = ICON_GROUPS.flatMap((g) => g.icons).find((i) => i.key === current)?.label;

  return (
    <div className="ipick">
      <div className="ipick-now">
        <span className="ipick-prev" key={current}><ProductIcon name={current} size={30} /></span>
        <div><b>{t('Ikon terpilih')}</b><small>{t(currentLabel || 'Mangkuk')}</small></div>
      </div>
      <div className="ipick-tabs" role="tablist">
        {ICON_GROUPS.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={tab === g.id} className={tab === g.id ? 'on' : ''} title={g.label} onClick={() => setTab(g.id)}>{t(g.short)}</button>
        ))}
      </div>
      <div className="ipick-title">{t(group.label)}</div>
      <div className="ipick-grid" key={group.id} role="listbox">
        {group.icons.map((i) => (
          <button key={i.key} type="button" role="option" aria-selected={current === i.key} className={current === i.key ? 'on' : ''} title={t(i.label)} aria-label={t(i.label)} onClick={() => onChange(i.key)}>
            <ProductIcon name={i.key} size={24} />
            <span>{t(i.label)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
