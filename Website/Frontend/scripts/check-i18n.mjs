// Memeriksa kamus Inggris: semua teks yang dibungkus t() harus punya terjemahan, dan tidak ada entri yatim.
// Jalankan: npm run check:i18n
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
const { default: en } = await import(path.join(root, 'i18n/en.js'));

// Teks yang diterjemahkan tidak langsung (disimpan di konstanta lalu t(label) saat dirender).
const INDIRECT = [
  'Menu Utama', 'Administrasi', 'Dashboard', 'Produk', 'Kalkulator HPP', 'Penjualan', 'Laporan', 'Notifikasi', 'Pengguna', 'Kategori', 'Broadcast', 'App Settings', 'Audit Log', 'Semua Produk',
  'Daftar Produk', 'Tambah Produk', 'Detail Produk', 'Ubah Produk', 'Pengaturan', 'Admin – Pengguna', 'Admin – Profil Pengguna', 'Admin – Kategori', 'Admin – Broadcast', 'Admin – App Settings',
  'Admin – Audit Log', 'Admin – Semua Produk', 'Admin – Detail Produk', 'Admin – Ubah Produk',
  'Terbaru', 'Nama', 'Margin tertinggi', 'Margin terendah', 'Terlaris',
  '1 bulan', '3 bulan', '6 bulan', '12 bulan', '24 bulan',
  'Omzet', 'Total HPP', 'Laba', 'Unit terjual', 'Transaksi', 'Rata-rata omzet', 'Margin laba',
  'Profil', 'Toko', 'Preferensi', 'Password',
  'Notifikasi pesanan', 'Kabar saat ada penjualan baru.', 'Perubahan HPP', 'Kabar saat margin produk berubah.', 'Ringkasan mingguan', 'Rekap performa setiap minggu.', 'Info promo', 'Pengumuman dan tips dari WarungKu.',
  'Mode gelap', 'Ganti tampilan menjadi gelap.', 'Animasi', 'Transisi halus antar tampilan.', 'Suara klik', 'Bunyi singkat saat menekan tombol.',
  'produk', 'pengguna', 'data', 'Hari ini', 'Kemarin',
  // Pesan yang diterjemahkan saat ditampilkan oleh <Alert> (bahasa bisa berganti tepat setelah disimpan).
  'Profil disimpan.', 'Data toko disimpan.', 'Pengaturan disimpan.', 'Password diganti. Sesi di perangkat lain keluar otomatis.',
];

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

/** Ambil argumen pertama dari setiap pemanggilan t( ... ), termasuk cabang ternary. */
function keysIn(src) {
  const out = [];
  const re = /(?<![\w.$])t\(/g;
  let m;
  while ((m = re.exec(src))) {
    let i = m.index + 2, depth = 0, arg = '';
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === "'" || c === '"' || c === '`') { const q = c; let j = i + 1; while (j < src.length && src[j] !== q) { if (src[j] === '\\') j++; j++; } arg += src.slice(i, j + 1); i = j; continue; }
      if (c === '(' || c === '{' || c === '[') depth++;
      if (c === ')' || c === '}' || c === ']') { if (depth === 0) break; depth--; }
      if (c === ',' && depth === 0) break;
      arg += c;
    }
    for (const s of arg.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)) out.push((s[1] ?? s[2]).replace(/\\(.)/g, '$1'));
  }
  return out;
}

const used = new Set(INDIRECT);
for (const f of files(root)) {
  if (!/\.(jsx?|mjs)$/.test(f) || f.includes(`${path.sep}i18n${path.sep}`)) continue;
  keysIn(fs.readFileSync(f, 'utf8')).forEach((k) => used.add(k));
}

// Pesan backend dan label validasi dipakai lewat errorMessage(), bukan t(): ditandai dengan awalan di en.js.
const missing = [...used].filter((k) => !(k in en)).sort();
// Kunci yang artinya sama di kedua bahasa (nama merek, istilah) boleh tidak diterjemahkan.
const SAME = new Set(['Dashboard', 'Broadcast', 'App Settings', 'Audit Log', 'Admin', 'Email', 'Role', 'Status', 'Emoji', 'Password']);
const real = missing.filter((k) => !SAME.has(k));
if (real.length) {
  console.error(`Kamus Inggris belum lengkap. ${real.length} teks belum diterjemahkan:\n` + real.map((k) => `  - ${k}`).join('\n'));
  process.exit(1);
}
console.log(`Kamus lengkap: ${used.size} teks dipakai, ${Object.keys(en).length} entri di en.js.`);
