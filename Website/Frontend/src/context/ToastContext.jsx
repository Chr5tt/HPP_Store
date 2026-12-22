import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useT } from './AuthContext';

const ToastCtx = createContext(null);
const KIND = { danger: 'error', error: 'error', success: 'success', warning: 'warning', info: 'info' };
const ICON = {
  success: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  error: <><path d="M6 6l12 12" /><path d="M18 6L6 18" /></>,
  warning: <><path d="M12 7v6" /><path d="M12 17h.01" /></>,
  info: <><path d="M12 11v6" /><path d="M12 7h.01" /></>,
};
const TITLE = { success: 'Berhasil', error: 'Terjadi kesalahan', warning: 'Perhatian', info: 'Informasi' };

function Toast({ toast, onDismiss }) {
  const t = useT();
  return (
    <div className={`toast toast-${toast.kind}${toast.leaving ? ' leaving' : ''}`} role={toast.kind === 'error' ? 'alert' : 'status'} style={{ '--dur': `${toast.duration}ms` }}>
      <span className="toast-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[toast.kind]}</svg></span>
      <div className="toast-main">
        <b>{t(TITLE[toast.kind])}</b>
        <span>{toast.message}</span>
      </div>
      <button type="button" className="toast-x" aria-label={t('Tutup')} onClick={() => onDismiss(toast.id)}>×</button>
      <i className="toast-bar" onAnimationEnd={() => onDismiss(toast.id)} />
    </div>
  );
}

/** Notifikasi pop up (toast) di pojok kanan atas. Hilang otomatis; berhenti sejenak saat kursor di atasnya. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const recent = useRef(new Map());
  const seq = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((l) => l.map((x) => (x.id === id && !x.leaving ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 280);
  }, []);

  const show = useCallback((type, message, opts = {}) => {
    const kind = KIND[type] || 'info';
    const text = String(message || '').trim();
    if (!text) return;
    const key = `${kind}|${text}`;
    const now = Date.now();
    if (now - (recent.current.get(key) || 0) < 800) return; // cegah dobel (StrictMode / klik cepat)
    recent.current.set(key, now);
    seq.current += 1;
    const toast = { id: seq.current, kind, message: text, duration: opts.duration || (kind === 'error' ? 6500 : 4500) };
    setToasts((l) => [...l.slice(-3), toast]);
  }, []);

  const api = useMemo(() => ({
    show, dismiss,
    success: (m, o) => show('success', m, o), error: (m, o) => show('error', m, o),
    warning: (m, o) => show('warning', m, o), info: (m, o) => show('info', m, o),
  }), [show, dismiss]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      {createPortal(<div className="toast-stack" aria-live="polite">{toasts.map((x) => <Toast key={x.id} toast={x} onDismiss={dismiss} />)}</div>, document.body)}
    </ToastCtx.Provider>
  );
}

const NOOP = { show() {}, dismiss() {}, success() {}, error() {}, warning() {}, info() {} };
export const useToast = () => useContext(ToastCtx) || NOOP;
export const hasToast = () => true;
