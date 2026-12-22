import { useEffect, useLayoutEffect, useState } from 'react';

/**
 * Posisi pop up yang menempel pada elemen pemicu (fixed, otomatis membuka ke atas bila ruang bawah kurang).
 * Menutup pop up saat klik di luar, tekan Esc, atau halaman di-scroll di luar pop up.
 */
export function usePopover(open, close, triggerRef, popRef, { estHeight = 280, align = 'left' } = {}) {
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const r = triggerRef.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(estHeight, 240) + 12 && r.top > below;
    setPos({ left: r.left, right: window.innerWidth - r.right, top: r.bottom + 6, bottom: window.innerHeight - r.top + 6, minWidth: r.width, up, maxHeight: Math.max(160, (up ? r.top : below) - 16) });
  }, [open, estHeight, triggerRef]);

  // Setelah tampil, geser bila melewati tepi layar.
  useLayoutEffect(() => {
    if (!pos || !popRef.current || pos.fixed) return;
    const w = popRef.current.offsetWidth;
    const left = Math.max(8, Math.min(pos.left, window.innerWidth - w - 8));
    if (left !== pos.left) setPos((p) => ({ ...p, left, fixed: true })); else setPos((p) => ({ ...p, fixed: true }));
  }, [pos, popRef]);

  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (!popRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) close(); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); triggerRef.current?.focus(); } };
    const scroll = (e) => { if (!popRef.current?.contains(e.target)) close(); };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key, true);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key, true); window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', close); };
  }, [open, close, popRef, triggerRef]);

  const style = pos ? { position: 'fixed', left: pos.left, minWidth: pos.minWidth, maxHeight: pos.maxHeight, ...(pos.up ? { bottom: pos.bottom } : { top: pos.top }), visibility: pos.fixed ? 'visible' : 'hidden' } : null;
  return { style, up: pos?.up };
}
