import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { locale } from '../i18n/core';
import { usePopover } from './usePopover';

const pad = (n) => String(n).padStart(2, '0');
const toYmd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
function parse(type, v) {
  const now = new Date();
  const base = { y: now.getFullYear(), m: now.getMonth(), d: now.getDate(), h: now.getHours(), mi: now.getMinutes(), has: false };
  if (!v) return base;
  const [date, time] = type === 'time' ? ['', v] : String(v).split('T');
  const out = { ...base, has: true };
  if (date) { const [y, m, d] = date.split('-').map(Number); Object.assign(out, { y, m: m - 1, d }); }
  if (time) { const [h, mi] = time.split(':').map(Number); Object.assign(out, { h, mi }); }
  return out;
}
const build = (type, s) => (type === 'date' ? toYmd(s.y, s.m, s.d) : type === 'time' ? `${pad(s.h)}:${pad(s.mi)}` : `${toYmd(s.y, s.m, s.d)}T${pad(s.h)}:${pad(s.mi)}`);

/**
 * Pengganti <input type="date | datetime-local | time"> dengan kalender dan pemilih jam beranimasi.
 * Nilai dan onChange(e.target.value) sama dengan input bawaan.
 */
export default function DateField({ type = 'date', value, onChange, min, max, required, className = '', id, ...rest }) {
  const lc = locale();
  const sel = parse(type, value);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: sel.y, m: sel.m });
  const trigger = useRef(null); const pop = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const { style, up } = usePopover(open, close, trigger, pop, { estHeight: type === 'time' ? 260 : 340 });

  useEffect(() => { if (open) setView({ y: sel.y, m: sel.m }); /* eslint-disable-next-line */ }, [open]);
  // Gulir kolom jam/menit ke nilai terpilih saat dibuka.
  useEffect(() => {
    if (!open || type === 'date') return;
    requestAnimationFrame(() => pop.current?.querySelectorAll('.dt-col').forEach((col) => { const el = col.querySelector('.on'); if (el) col.scrollTop = el.offsetTop - col.clientHeight / 2 + el.clientHeight / 2; }));
  }, [open, type, style]);

  const emit = (next) => onChange?.({ target: { value: build(type, next) } });
  const monthName = useMemo(() => new Date(view.y, view.m, 1).toLocaleDateString(lc, { month: 'long', year: 'numeric' }), [view, lc]);
  const days = useMemo(() => {
    const first = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Senin = 0
    const dim = new Date(view.y, view.m + 1, 0).getDate();
    const prev = new Date(view.y, view.m, 0).getDate();
    return Array.from({ length: 42 }, (_, i) => {
      const n = i - first + 1;
      if (n < 1) return { y: view.y, m: view.m - 1, d: prev + n, other: true };
      if (n > dim) return { y: view.y, m: view.m + 1, d: n - dim, other: true };
      return { y: view.y, m: view.m, d: n };
    });
  }, [view]);
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lc, { weekday: 'short' })), [lc]);
  const now = new Date(); const today = toYmd(now.getFullYear(), now.getMonth(), now.getDate());
  const minD = min ? String(min).slice(0, 10) : null; const maxD = max ? String(max).slice(0, 10) : null;

  const text = !value ? '' : type === 'time' ? value
    : new Date(sel.y, sel.m, sel.d, sel.h, sel.mi).toLocaleString(lc, type === 'date' ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  const shift = (n) => setView((v) => { const d = new Date(v.y, v.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const pick = (d) => {
    const ymd = toYmd(new Date(d.y, d.m, d.d).getFullYear(), new Date(d.y, d.m, d.d).getMonth(), new Date(d.y, d.m, d.d).getDate());
    if ((minD && ymd < minD) || (maxD && ymd > maxD)) return;
    const dt = new Date(d.y, d.m, d.d);
    emit({ ...sel, y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate() });
    if (type === 'date') close();
  };

  return (
    <span className="dd" style={{ display: 'block', position: 'relative' }}>
      <button ref={trigger} id={id} type="button" className={`input dd-trigger dt-trigger ${className.replace(/\binput\b/, '').trim()}${open ? ' open' : ''}${text ? '' : ' is-empty'}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)} {...rest}>
        <span className="dd-label">{text || '—'}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {type === 'time' ? <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> : <><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></>}
        </svg>
      </button>
      {required && <input className="dd-req" tabIndex={-1} aria-hidden="true" required value={value || ''} onChange={() => {}} />}
      {open && createPortal(
        <div ref={pop} className={`dd-pop dt-pop${up ? ' up' : ''}`} role="dialog" style={style || { visibility: 'hidden', position: 'fixed' }}>
          <div className="dt-wrap">
            {type !== 'time' && (
              <div className="dt-cal">
                <div className="dt-head">
                  <button type="button" className="dt-nav" aria-label="Bulan sebelumnya" onClick={() => shift(-1)}>‹</button>
                  <b>{monthName}</b>
                  <button type="button" className="dt-nav" aria-label="Bulan berikutnya" onClick={() => shift(1)}>›</button>
                </div>
                <div className="dt-grid dt-wd">{weekdays.map((w) => <span key={w}>{w}</span>)}</div>
                <div className="dt-grid" key={`${view.y}-${view.m}`}>
                  {days.map((d, i) => {
                    const dt = new Date(d.y, d.m, d.d); const ymd = toYmd(dt.getFullYear(), dt.getMonth(), dt.getDate());
                    const off = (minD && ymd < minD) || (maxD && ymd > maxD);
                    const on = sel.has && ymd === toYmd(sel.y, sel.m, sel.d);
                    return <button key={i} type="button" disabled={off} className={`dt-day${d.other ? ' other' : ''}${on ? ' on' : ''}${ymd === today ? ' today' : ''}`} onClick={() => pick(d)}>{dt.getDate()}</button>;
                  })}
                </div>
              </div>
            )}
            {type !== 'date' && (
              <div className="dt-time">
                <div className="dt-col" aria-label="Jam">{Array.from({ length: 24 }, (_, h) => <button key={h} type="button" className={sel.has && sel.h === h ? 'on' : ''} onClick={() => emit({ ...sel, h })}>{pad(h)}</button>)}</div>
                <div className="dt-col" aria-label="Menit">{Array.from({ length: 60 }, (_, m) => <button key={m} type="button" className={sel.has && sel.mi === m ? 'on' : ''} onClick={() => emit({ ...sel, mi: m })}>{pad(m)}</button>)}</div>
              </div>
            )}
          </div>
          <div className="dt-foot">
            <button type="button" className="link-btn" onClick={() => { const n = new Date(); const s = { y: n.getFullYear(), m: n.getMonth(), d: n.getDate(), h: n.getHours(), mi: n.getMinutes() }; if (maxD && toYmd(s.y, s.m, s.d) > maxD) return; emit(s); setView({ y: s.y, m: s.m }); if (type === 'date') close(); }}>{type === 'time' ? 'Sekarang' : type === 'date' ? 'Hari ini' : 'Sekarang'}</button>
            {type !== 'date' && <button type="button" className="btn btn-primary btn-sm" onClick={close}>OK</button>}
          </div>
        </div>,
        document.body,
      )}
    </span>
  );
}
