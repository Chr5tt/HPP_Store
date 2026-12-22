import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useT } from './AuthContext';
import Modal from '../components/Modal';

const DialogCtx = createContext(null);

/**
 * Pengganti window.confirm / window.prompt dengan pop up beranimasi.
 *   const ok = await confirm('Hapus produk ini?', { danger: true, confirmText: 'Hapus' });
 *   const val = await prompt('Jumlah porsi?', { defaultValue: '10', inputType: 'number', validate, expect: 'HAPUS' });
 * confirm -> true/false; prompt -> string atau null bila dibatalkan.
 */
export function DialogProvider({ children }) {
  const t = useT();
  const [dlg, setDlg] = useState(null);
  const ref = useRef(null);

  const open = useCallback((kind, message, opts = {}) => new Promise((resolve) => {
    ref.current?.resolve(kind === 'confirm' ? false : null);
    const d = { kind, message, opts, resolve, closing: false, value: opts.defaultValue ?? '', error: '' };
    ref.current = d;
    setDlg(d);
  }), []);

  const finish = useCallback((result) => {
    const d = ref.current;
    if (!d || d.closing) return;
    d.closing = true;
    setDlg({ ...d });
    setTimeout(() => { if (ref.current === d) { ref.current = null; setDlg(null); } d.resolve(result); }, 180);
  }, []);

  const api = useMemo(() => ({
    confirm: (message, opts) => open('confirm', message, opts),
    prompt: (message, opts) => open('prompt', message, opts),
  }), [open]);

  const d = dlg;
  const isPrompt = d?.kind === 'prompt';
  const o = d?.opts || {};
  const matches = !o.expect || String(d?.value || '').trim().toUpperCase() === String(o.expect).toUpperCase();

  const submit = () => {
    if (!d || d.closing) return;
    if (!isPrompt) { finish(true); return; }
    const err = o.validate ? o.validate(d.value) : '';
    if (err) { const next = { ...ref.current, error: err }; ref.current = next; setDlg(next); return; }
    finish(String(d.value));
  };
  const setValue = (v) => { const next = { ...ref.current, value: v, error: '' }; ref.current = next; setDlg(next); };

  return (
    <DialogCtx.Provider value={api}>
      {children}
      {d && (
        <Modal
          title={o.title || (isPrompt ? t('Masukkan data') : t('Konfirmasi'))} closing={d.closing} instantClose
          onClose={() => finish(isPrompt ? null : false)}
          footer={(
            <>
              <button type="button" className="btn" onClick={() => finish(isPrompt ? null : false)} autoFocus={!isPrompt && o.danger}>{o.cancelText || t('Batal')}</button>
              <button type="button" className={`btn ${o.danger ? 'btn-danger' : 'btn-primary'}`} disabled={!matches} onClick={submit} autoFocus={!isPrompt && !o.danger}>{o.confirmText || (o.danger ? t('Hapus') : t('OK'))}</button>
            </>
          )}
        >
          <div className="dlg">
            <span className={`dlg-ic ${o.danger ? 'danger' : ''}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {o.danger ? <><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4" /><path d="M12 17h.01" /></> : <><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></>}
              </svg>
            </span>
            <div className="dlg-body">
              <p>{d.message}</p>
              {isPrompt && (
                <>
                  <input
                    className={`input${d.error ? ' invalid' : ''}`} type={o.inputType || 'text'} min={o.inputType === 'number' ? 1 : undefined}
                    autoFocus value={d.value} placeholder={o.placeholder || ''} aria-label={o.label || d.message}
                    onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (matches) submit(); } }}
                  />
                  {d.error && <small className="dlg-err">{d.error}</small>}
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
    </DialogCtx.Provider>
  );
}

export const useDialog = () => useContext(DialogCtx) || { confirm: async (m) => window.confirm(m), prompt: async (m, o) => window.prompt(m, o?.defaultValue) };
