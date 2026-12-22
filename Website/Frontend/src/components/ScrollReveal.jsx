import { useEffect } from 'react';
import { motionOff } from '../utils/motion';

// Elemen yang muncul dengan animasi saat masuk layar (scroll). Isi modal dan menu tidak ikut.
const SELECTOR = '.card, .home-card, .home-section h2, .home-banner h2, .home-banner .btn, .empty, .notif';

/**
 * Animasi "reveal" otomatis: elemen di SELECTOR diberi kelas .reveal (tersembunyi), lalu .in saat terlihat.
 * Penting: saat efek dibersihkan (React StrictMode, hot reload, unmount), elemen yang belum sempat
 * muncul dikembalikan ke keadaan normal agar tidak ada konten yang tertinggal tak terlihat.
 */
export default function ScrollReveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || motionOff()) return undefined;
    const pending = new Set();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
        pending.delete(e.target);
      }
    }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });

    const scan = () => {
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (pending.has(el) || el.classList.contains('in') || el.closest('.modal, .menu-pop')) return;
        const idx = [...(el.parentElement?.children || [])].filter((c) => c.matches(SELECTOR)).indexOf(el);
        el.style.setProperty('--reveal-delay', `${Math.min(Math.max(idx, 0), 6) * 60}ms`);
        el.classList.add('reveal');
        pending.add(el);
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    // Pengaman: apa pun yang belum muncul setelah 2,5 detik tetapi sudah ada di layar, langsung ditampilkan.
    const safety = setInterval(() => {
      pending.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!el.isConnected) { pending.delete(el); return; }
        if (r.top < window.innerHeight && r.bottom > 0 && Date.now() - (el._revealAt ||= Date.now()) > 2500) {
          el.classList.add('in'); io.unobserve(el); pending.delete(el);
        }
      });
    }, 1000);

    return () => {
      io.disconnect();
      mo.disconnect();
      clearInterval(safety);
      pending.forEach((el) => el.classList.remove('reveal'));
    };
  }, []);
  return null;
}
