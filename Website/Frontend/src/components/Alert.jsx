import { useEffect } from 'react';
import { useT } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Pesan hasil aktivitas. Secara bawaan tampil sebagai pop up (toast) beranimasi di pojok kanan atas.
 * Pakai `inline` untuk pesan yang harus tetap menempel di halaman (mis. link reset tidak valid).
 */
export default function Alert({ type = 'danger', children, onClose, inline = false }) {
  const t = useT();
  const toast = useToast();
  const text = typeof children === 'string' ? children : '';
  const asToast = !inline && typeof children === 'string';

  useEffect(() => {
    if (!asToast || !text) return;
    toast.show(type, t(text));
    onClose?.(); // kosongkan state pemanggil supaya pesan yang sama bisa muncul lagi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, asToast]);

  if (!children || asToast) return null;
  return (
    <div className={`alert alert-${type}`} role="alert">
      <div>{typeof children === 'string' ? t(children) : children}</div>
      {onClose && <button type="button" className="alert-close" aria-label={t('Tutup')} onClick={onClose}>×</button>}
    </div>
  );
}
