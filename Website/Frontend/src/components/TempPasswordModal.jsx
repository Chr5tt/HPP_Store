import { useState } from 'react';
import Icon from './Icon';
import Modal from './Modal';
import { useT } from '../context/AuthContext';

/** Tampilkan password sementara hasil buat/reset akun. Hanya muncul sekali. */
export default function TempPasswordModal({ email, password, onClose }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try { await navigator.clipboard.writeText(password); setCopied(true); } catch { setCopied(false); }
  };

  return (
    <Modal title={t('Password sementara')} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>{t('Selesai')}</button>}>
      <p className="muted">{t('Berikan password ini kepada {email}. Pengguna wajib menggantinya saat login pertama.', { email })}</p>
      <div className="copy-box">
        <code>{password}</code>
        <button type="button" className="btn btn-soft btn-sm" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? t('Tersalin') : t('Salin')}</button>
      </div>
      <p className="hint">{t('Catat sekarang. Password ini tidak akan ditampilkan lagi.')}</p>
    </Modal>
  );
}
