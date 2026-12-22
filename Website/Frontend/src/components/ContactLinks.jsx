import { publicApi } from '../services/api';
import useFetch from '../hooks/useFetch';
import { useT } from '../context/AuthContext';
import Icon from './Icon';

const withProtocol = (v) => (/^https?:\/\//i.test(v) ? v : /^[a-z][a-z0-9+.-]*:/i.test(v) ? null : `https://${v}`);

/** Ubah isi pengaturan kontak menjadi tautan yang aman (hanya http/https, mailto, wa.me). */
export function buildContacts(c = {}) {
  const out = [];
  const wa = String(c.whatsapp || '').trim();
  if (wa) {
    let d = wa.replace(/\D/g, '');
    if (d.startsWith('0')) d = `62${d.slice(1)}`;
    if (d.length >= 8) out.push({ key: 'whatsapp', icon: 'whatsapp', label: wa, href: `https://wa.me/${d}`, title: 'WhatsApp' });
  }
  const mail = String(c.email || '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) out.push({ key: 'email', icon: 'mail', label: mail, href: `mailto:${mail}`, title: 'Email' });
  const ig = String(c.instagram || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  if (/^[A-Za-z0-9._]{1,30}$/.test(ig)) out.push({ key: 'instagram', icon: 'instagram', label: `@${ig}`, href: `https://instagram.com/${ig}`, title: 'Instagram' });
  const web = String(c.website || '').trim();
  const url = web && withProtocol(web);
  if (url) out.push({ key: 'website', icon: 'globe', label: url.replace(/^https?:\/\//i, '').replace(/\/$/, ''), href: url, title: 'Website' });
  return out;
}

/** Tautan kontak dari Pengaturan Aplikasi (admin). Tidak tampil bila belum ada yang diisi. */
export default function ContactLinks({ className = '' }) {
  const t = useT();
  const { data } = useFetch(() => publicApi.config(), []);
  const items = buildContacts(data?.contact);
  if (!items.length) return null;
  return (
    <div className={`contact ${className}`} role="group" aria-label={t('Hubungi kami')}>
      <span className="contact-title">{t('Butuh bantuan? Hubungi kami')}</span>
      <div className="contact-list">
      {items.map((i) => (
        <a key={i.key} href={i.href} target={i.key === 'email' ? undefined : '_blank'} rel="noopener noreferrer" className="contact-icon" title={`${i.title}: ${i.label}`} aria-label={`${i.title}: ${i.label}`}>
          <Icon name={i.icon} size={20} />
        </a>
      ))}
      </div>
    </div>
  );
}
