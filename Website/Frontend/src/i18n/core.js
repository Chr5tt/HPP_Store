// Terjemahan sederhana: teks sumber berbahasa Indonesia menjadi kunci kamus.
// Teks yang belum ada di kamus tampil apa adanya (Indonesia), jadi tidak pernah kosong.
import en from './en';

const KEY = 'hpp_lang';
let current = 'id';
try { current = localStorage.getItem(KEY) === 'en' ? 'en' : 'id'; } catch { /* storage tidak tersedia */ }

export const getLang = () => current;
export const locale = () => (current === 'en' ? 'en-US' : 'id-ID');

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'id';
  if (next !== current) {
    current = next;
    try { localStorage.setItem(KEY, current); } catch { /* abaikan */ }
  }
  if (typeof document !== 'undefined' && document.documentElement.lang !== current) document.documentElement.lang = current;
}

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : s);

const PASSWORD_PARTS = {
  'minimal 8 karakter': 'at least 8 characters',
  'maksimal 128 karakter': 'at most 128 characters',
  'harus mengandung huruf': 'must contain letters',
  'harus mengandung angka': 'must contain numbers',
};

// Pesan validasi backend bersifat dinamis (memuat nama kolom dan angka), jadi dicocokkan dengan pola.
const PATTERNS = [
  [/^Password (.+)\.$/, (_, p) => `Password ${p.split(', ').map((x) => PASSWORD_PARTS[x] || x).join(', ')}.`],
  [/^(.+) wajib diisi\.$/, (_, l) => `${tr(l)} is required.`],
  [/^(.+) minimal (\d+) karakter\.$/, (_, l, n) => `${tr(l)} must be at least ${n} characters.`],
  [/^(.+) maksimal (\d+) karakter\.$/, (_, l, n) => `${tr(l)} must be at most ${n} characters.`],
  [/^(.+) minimal (\d+) item\.$/, (_, l, n) => `${tr(l)} must have at least ${n} items.`],
  [/^(.+) maksimal (\d+) item\.$/, (_, l, n) => `${tr(l)} must have at most ${n} items.`],
  [/^(.+) minimal (\d+)\.$/, (_, l, n) => `${tr(l)} must be at least ${n}.`],
  [/^(.+) maksimal (\d+)\.$/, (_, l, n) => `${tr(l)} must be at most ${n}.`],
  [/^(.+) harus berupa angka\.$/, (_, l) => `${tr(l)} must be a number.`],
  [/^(.+) harus berupa bilangan bulat\.$/, (_, l) => `${tr(l)} must be a whole number.`],
  [/^(.+) harus berupa daftar\.$/, (_, l) => `${tr(l)} must be a list.`],
  [/^(.+) harus berupa teks\.$/, (_, l) => `${tr(l)} must be text.`],
  [/^(.+) harus berupa tanggal yang valid\.$/, (_, l) => `${tr(l)} must be a valid date.`],
  [/^(.+) harus berupa true atau false\.$/, (_, l) => `${tr(l)} must be true or false.`],
  [/^(.+) harus berformat HH:MM\.$/, (_, l) => `${tr(l)} must use the HH:MM format.`],
  [/^(.+) harus salah satu dari: (.+)\.$/, (_, l, v) => `${tr(l)} must be one of: ${v}.`],
  [/^(.+) tidak valid\.$/, (_, l) => `${tr(l)} is invalid.`],
];

export function translate(lang, text, vars) {
  if (typeof text !== 'string') return text;
  let out = text;
  if (lang === 'en') {
    out = en[text];
    if (out === undefined) {
      for (const [re, fn] of PATTERNS) {
        const m = text.match(re);
        if (m) { out = fn(...m); break; }
      }
    }
    if (out === undefined) out = text;
  }
  return fill(out, vars);
}

/** Terjemahkan memakai bahasa aktif. Untuk kode non-React (mis. pesan error). */
export const tr = (text, vars) => translate(current, text, vars);
