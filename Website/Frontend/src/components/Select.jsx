import { Children, Fragment, forwardRef, isValidElement, useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePopover } from './usePopover';
import ProductIcon from './ProductIcon';

function parseOptions(children) {
  const out = [];
  const walk = (nodes) => Children.forEach(nodes, (c) => {
    if (!isValidElement(c)) return;
    if (c.type === Fragment) { walk(c.props.children); return; }
    if (c.type === 'option') {
      const label = Children.toArray(c.props.children).join('');
      out.push({ value: String(c.props.value ?? label), label, icon: c.props['data-icon'], disabled: Boolean(c.props.disabled) });
    }
  });
  walk(children);
  return out;
}

/**
 * Pengganti <select> bawaan browser: dropdown beranimasi, bisa dipakai dengan keyboard.
 * API sama dengan <select> (value, onChange(e.target.value), <option> sebagai anak).
 */
const Select = forwardRef(function Select({ value, onChange, children, className = '', style, disabled, required, id, name, ...rest }, fwdRef) {
  const opts = parseOptions(children);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const trigger = useRef(null);
  const pop = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const { style: popStyle, up } = usePopover(open, close, trigger, pop, { estHeight: Math.min(opts.length * 36 + 12, 280) });

  const current = opts.find((o) => o.value === String(value ?? ''));
  const setRef = (el) => { trigger.current = el; if (typeof fwdRef === 'function') fwdRef(el); else if (fwdRef) fwdRef.current = el; };

  const choose = (o) => {
    if (o.disabled) return;
    onChange?.({ target: { value: o.value, name } });
    setOpen(false);
    trigger.current?.focus();
  };
  const openMenu = () => { if (disabled) return; setActive(Math.max(0, opts.findIndex((o) => o.value === String(value ?? '')))); setOpen(true); };
  const move = (dir) => {
    let i = active;
    for (let n = 0; n < opts.length; n += 1) { i = (i + dir + opts.length) % opts.length; if (!opts[i].disabled) break; }
    setActive(i);
    pop.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (e) => {
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu(); } return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (opts[active]) choose(opts[active]); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <span className="dd" style={{ display: style?.width === 'auto' ? 'inline-block' : 'block', position: 'relative', ...(style?.width && style.width !== 'auto' ? { width: style.width } : {}), ...(style?.maxWidth ? { maxWidth: style.maxWidth } : {}) }}>
      <button
        ref={setRef} id={id} type="button" className={`select dd-trigger ${className.replace(/\bselect\b/, '').trim()}${open ? ' open' : ''}${current && current.value === '' ? ' is-empty' : ''}`}
        style={{ ...style, width: style?.width === 'auto' ? 'auto' : '100%', maxWidth: undefined }} disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => (open ? close() : openMenu())} onKeyDown={onKeyDown} {...rest}
      >
        <span className="dd-label">{current?.icon && <ProductIcon name={current.icon} size={16} className="dd-ic" />}{current ? current.label : ''}</span>
      </button>
      {required && <input className="dd-req" tabIndex={-1} aria-hidden="true" required value={String(value ?? '')} onChange={() => {}} />}
      {open && createPortal(
        <div ref={pop} className={`dd-pop${up ? ' up' : ''}`} role="listbox" style={popStyle || { visibility: 'hidden', position: 'fixed' }}>
          {opts.map((o, i) => (
            <div
              key={`${o.value}-${i}`} data-i={i} role="option" aria-selected={o.value === String(value ?? '')} aria-disabled={o.disabled}
              className={`dd-opt${o.value === String(value ?? '') ? ' sel' : ''}${i === active ? ' act' : ''}${o.disabled ? ' off' : ''}`}
              onMouseEnter={() => !o.disabled && setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)}
            >
              <span className="dd-text">{o.icon && <ProductIcon name={o.icon} size={16} className="dd-ic" />}{o.label}</span>
              {o.value === String(value ?? '') && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </span>
  );
});

export default Select;
