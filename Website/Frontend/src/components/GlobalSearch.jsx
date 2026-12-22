import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useT } from '../context/AuthContext';
import { adminApi, categoryApi, notificationApi, productApi } from '../services/api';
import { ADMIN_PAGES, USER_PAGES } from './searchCatalog';
import Icon from './Icon';
import ProductIcon from './ProductIcon';

const rowsOf = (r) => (Array.isArray(r) ? r : r?.data || []);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Pencarian cepat di header (Ctrl + K). Mencari halaman/fitur, kategori, produk (termasuk produk dalam
 * kategori yang cocok), notifikasi, dan (admin) pengguna. Kolom kosong menampilkan pintasan halaman.
 */
export default function GlobalSearch() {
  const t = useT();
  const { user } = useAuth();
  const navigate = useNavigate();
  const admin = user.role === 'admin';
  const catalog = admin ? ADMIN_PAGES : USER_PAGES;
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(null);
  const [notes, setNotes] = useState(null);
  const [users, setUsers] = useState(null);
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const box = useRef(null);
  const term = q.trim();
  const tokens = useMemo(() => norm(term).split(/\s+/).filter(Boolean), [term]);
  const hit = (text) => { const h = norm(text); return tokens.every((tk) => h.includes(tk)); };

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); setOpen(true); } };
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, []);

  // Data pendukung dimuat sekali saat kolom cari pertama kali dibuka.
  useEffect(() => {
    if (!open) return;
    if (categories === null) categoryApi.list().then((r) => setCategories(rowsOf(r))).catch(() => setCategories([]));
    if (notes === null) notificationApi.list({ limit: 50 }).then((r) => setNotes(rowsOf(r))).catch(() => setNotes([]));
    if (admin && users === null) adminApi.users({ role: 'user' }).then((r) => setUsers(rowsOf(r))).catch(() => setUsers([]));
  }, [open, admin, categories, notes, users]);

  const matchedCats = useMemo(() => (term ? (categories || []).filter((c) => hit(c.name)).slice(0, 3) : []), [term, categories]); // eslint-disable-line react-hooks/exhaustive-deps

  // Produk: cocok nama (server) + isi kategori yang cocok (pengguna). Ditunda 250 ms.
  useEffect(() => {
    if (term.length < 2) { setProducts([]); return undefined; }
    let alive = true;
    const id = setTimeout(async () => {
      try {
        const byName = rowsOf(await (admin ? adminApi.products({ q: term, limit: 6 }) : productApi.list({ q: term, limit: 6 })));
        const byCat = !admin && matchedCats[0] ? rowsOf(await productApi.list({ category_id: matchedCats[0].id, limit: 6 })) : [];
        const seen = new Set();
        const merged = [...byName, ...byCat].filter((p) => (seen.has(p.id) ? false : seen.add(p.id)));
        if (alive) setProducts(merged.slice(0, 6));
      } catch { if (alive) setProducts([]); }
    }, 250);
    return () => { alive = false; clearTimeout(id); };
  }, [term, admin, matchedCats]);

  const results = useMemo(() => {
    const out = [];
    const pages = term ? catalog.filter((p) => hit(`${p.label} ${t(p.label)} ${p.kw}`)) : catalog.slice(0, 6);
    pages.slice(0, 6).forEach((p) => out.push({ key: `p${p.to}`, group: 'Halaman', icon: <Icon name={p.icon} size={16} />, label: t(p.label), to: p.to }));
    if (!term) return out;
    matchedCats.forEach((c) => out.push({ key: `c${c.id}`, group: 'Kategori', icon: <Icon name="tag" size={16} />, label: c.name, sub: t('Lihat semua produk di kategori ini'), to: admin ? `/admin/produk?kategori=${encodeURIComponent(c.name)}` : `/produk?kategori=${c.id}` }));
    products.forEach((p) => out.push({ key: `pr${p.id}`, group: 'Produk', icon: <ProductIcon name={p.emoji} size={16} />, label: p.name, sub: p.category?.name, to: admin ? `/admin/produk/${p.id}` : `/produk/${p.id}` }));
    if (term.length >= 2) out.push({ key: 'allprod', group: 'Produk', icon: <Icon name="search" size={16} />, label: t('Lihat semua produk: "{q}"', { q: term }), to: `${admin ? '/admin/produk' : '/produk'}?q=${encodeURIComponent(term)}` });
    (notes || []).filter((n) => hit(`${n.title} ${n.body}`)).slice(0, 3).forEach((n) => out.push({ key: `n${n.id}`, group: 'Notifikasi', icon: <Icon name="bell" size={16} />, label: n.title, to: '/notifikasi' }));
    (users || []).filter((u) => hit(`${u.name} ${u.email}`)).slice(0, 4).forEach((u) => out.push({ key: `u${u.id}`, group: 'Pengguna', icon: <Icon name="users" size={16} />, label: u.name, sub: u.email, to: `/admin/pengguna/${u.id}` }));
    return out;
  }, [term, catalog, matchedCats, products, notes, users, admin, t]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setActive(0); }, [term]);

  const go = (r) => { setOpen(false); setQ(''); input.current?.blur(); navigate(r.to); };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(results[active]); }
  };

  let lastGroup = '';
  return (
    <div className="gsearch" ref={box} onClick={() => input.current?.focus()}>
      <Icon name="search" size={17} />
      <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} placeholder={t('Cari produk, kategori, atau fitur...')} aria-label={t('Cari')} />
      <kbd>Ctrl K</kbd>
      {open && (
        <div className="gs-pop" role="listbox">
          {results.length === 0 && <div className="gs-empty">{t('Tidak ada hasil untuk "{q}".', { q: term })}</div>}
          {results.map((r, i) => {
            const head = r.group !== lastGroup ? <div className="gs-group">{term ? t(r.group) : t('Pintasan halaman')}</div> : null;
            lastGroup = r.group;
            return (
              <div key={r.key}>
                {head}
                <div role="option" aria-selected={i === active} className={`gs-item${i === active ? ' on' : ''}`} onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); go(r); }}>
                  <span className="gs-ic">{r.icon}</span>
                  <span className="gs-text"><b>{r.label}</b>{r.sub && <small>{r.sub}</small>}</span>
                  <Icon name="arrowright" size={14} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
