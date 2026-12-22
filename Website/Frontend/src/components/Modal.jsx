import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../context/AuthContext';
import { motionOff } from '../utils/motion';

/** Dialog di tengah layar dengan animasi buka/tutup. Tutup dengan Esc, klik latar, atau tombol ×. */
export default function Modal({ title, onClose, children, footer, closing: forceClosing = false, instantClose = false }) {
  const t = useT();
  const [closing, setClosing] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Mainkan animasi keluar dulu, baru panggil onClose.
  const close = useCallback(() => {
    if (instantClose || motionOff()) { closeRef.current(); return; }
    setClosing(true);
    setTimeout(() => closeRef.current(), 170);
  }, [instantClose]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [close]);

  return createPortal(
    <div className={`modal-backdrop${closing || forceClosing ? ' closing' : ''}`} onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          <button type="button" className="modal-x" aria-label={t('Tutup')} onClick={close}>×</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
