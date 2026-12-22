import { useLayoutEffect, useRef, useState } from 'react';
import Select from './Select';

/**
 * Select untuk filter bar. Lebarnya mengikuti teks yang sedang dipilih,
 * jadi panah tidak terpisah jauh dari teks saat pilihan lain lebih panjang.
 * options: [[value, label], ...]
 */
export default function FilterSelect({ value, onChange, options, ...rest }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(null);
  const current = options.find(([v]) => String(v) === String(value)) || options[0];
  const label = String(current?.[1] ?? '');

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const cs = getComputedStyle(el);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const padding = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      setWidth(Math.ceil(ctx.measureText(label).width + padding + 6));
    };
    measure();
    document.fonts?.ready.then(measure); // ukur ulang setelah font Inter selesai dimuat
    return () => { alive = false; };
  }, [label]);

  return (
    <Select ref={ref} className="select" style={width ? { width } : undefined} value={value} onChange={onChange} {...rest}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </Select>
  );
}
