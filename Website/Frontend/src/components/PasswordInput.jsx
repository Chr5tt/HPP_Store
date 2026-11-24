import { useState } from 'react';
import { useT } from '../context/AuthContext';
import Icon from './Icon';

// Gaya ditulis langsung di sini supaya ikon mata selalu berada DI DALAM kolom,
// walau index.css belum memuat aturan .pw / .pw-toggle.
const wrapStyle = { position: 'relative' };
const toggleStyle = {
  position: 'absolute', top: 0, right: 0, bottom: 0, width: 42,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  margin: 0, padding: 0, background: 'transparent', border: 0, borderRadius: '0 10px 10px 0',
  color: 'var(--muted, #7B8797)', cursor: 'pointer',
};

/** Kolom password dengan tombol mata untuk menampilkan / menyembunyikan isi. Props lain diteruskan ke <input>. */
export default function PasswordInput({ className = 'input', style, ...props }) {
  const t = useT();
  const [show, setShow] = useState(false);
  const label = show ? t('Sembunyikan password') : t('Tampilkan password');
  return (
    <div className="pw" style={wrapStyle}>
      <input {...props} type={show ? 'text' : 'password'} className={className} style={{ ...style, paddingRight: 46 }} />
      <button type="button" className="pw-toggle" style={toggleStyle} onClick={() => setShow((s) => !s)} aria-label={label} aria-pressed={show} title={label}>
        <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  );
}