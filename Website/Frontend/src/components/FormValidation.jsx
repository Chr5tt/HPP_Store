import { useEffect } from 'react';
import { useT } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/** Teks label kolom untuk pesan validasi. */
function labelOf(el, t) {
  const raw = el.labels?.[0]?.textContent || el.closest('.field')?.querySelector('label')?.textContent || el.getAttribute('aria-label') || el.placeholder || '';
  return raw.replace(/[*:]\s*$/, '').trim() || t('Kolom ini');
}

function messageOf(el, t) {
  const label = labelOf(el, t);
  const v = el.validity;
  const fill = (s, vars) => t(s, vars);
  if (v.valueMissing) return fill('{label} wajib diisi.', { label });
  if (v.typeMismatch) return el.type === 'email' ? fill('Format email tidak valid.') : fill('{label} tidak valid.', { label });
  if (v.rangeOverflow) return el.dataset.msgMax ? fill(el.dataset.msgMax, { max: el.max }) : fill('{label} maksimal {max}.', { label, max: el.max });
  if (v.rangeUnderflow) return fill('{label} minimal {min}.', { label, min: el.min });
  if (v.tooShort) return fill('{label} minimal {n} karakter.', { label, n: el.minLength });
  if (v.tooLong) return fill('{label} maksimal {n} karakter.', { label, n: el.maxLength });
  if (v.stepMismatch) return fill('{label} harus berupa angka bulat.', { label });
  if (v.patternMismatch) return el.title || fill('Format {label} tidak sesuai.', { label });
  return el.validationMessage;
}

/**
 * Mengganti gelembung validasi bawaan browser (mis. "Value must be less than or equal to 29.")
 * dengan notifikasi pop up berbahasa aplikasi. Berlaku untuk semua form: required, min, max, panjang, format email.
 */
export default function FormValidation() {
  const t = useT();
  const toast = useToast();

  useEffect(() => {
    let busy = false;
    const onInvalid = (e) => {
      e.preventDefault(); // cegah gelembung bawaan browser
      const el = e.target;
      if (busy) return; // satu form bisa melaporkan banyak kolom sekaligus: tampilkan yang pertama saja
      busy = true;
      setTimeout(() => { busy = false; }, 0);
      toast.warning(messageOf(el, t));
      const focusEl = el.classList.contains('dd-req') ? el.parentElement?.querySelector('.dd-trigger') || el : el;
      focusEl.classList.remove('field-invalid');
      void focusEl.offsetWidth; // mulai ulang animasi getar
      focusEl.classList.add('field-invalid');
      focusEl.focus?.({ preventScroll: false });
    };
    const clear = (e) => e.target.classList?.remove('field-invalid');
    document.addEventListener('invalid', onInvalid, true);
    document.addEventListener('input', clear, true);
    document.addEventListener('click', clear, true);
    return () => { document.removeEventListener('invalid', onInvalid, true); document.removeEventListener('input', clear, true); document.removeEventListener('click', clear, true); };
  }, [t, toast]);

  return null;
}
