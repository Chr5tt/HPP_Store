'use strict';
const { E } = require('../lib/errors');
const { check } = require('../lib/validate');
const { audit, getAppSetting, publicUser } = require('../lib/services');
const { ANY, USER } = require('../auth');
const { loadSettings, loadStore } = require('./auth');

const profileSchema = {
  name: { type: 'string', min: 2, max: 80, label: 'Nama lengkap' },
  email: { type: 'email', label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, label: 'No. telepon' },
  address: { type: 'string', allowEmpty: true, max: 200, label: 'Alamat' },
};

const storeSchema = {
  name: { type: 'string', min: 2, max: 80, label: 'Nama warung' },
  open_time: { type: 'time', label: 'Jam buka' },
  close_time: { type: 'time', label: 'Jam tutup' },
  address: { type: 'string', allowEmpty: true, max: 200, label: 'Alamat warung' },
};

const settingsSchema = {
  notif_orders: { type: 'bool', label: 'Notifikasi pesanan' },
  notif_hpp: { type: 'bool', label: 'Pengingat HPP' },
  notif_weekly: { type: 'bool', label: 'Laporan mingguan' },
  notif_promo: { type: 'bool', label: 'Promo & tips' },
  dark_mode: { type: 'bool', label: 'Mode gelap' },
  animations: { type: 'bool', label: 'Animasi' },
  click_sound: { type: 'bool', label: 'Suara klik' },
  language: { type: 'enum', values: ['id', 'en'], label: 'Bahasa' },
};

function updateColumns(ctx, table, keyColumn, keyValue, values, extraSet = '') {
  const cols = Object.keys(values);
  if (!cols.length) throw E.badRequest('Tidak ada data yang diubah.');
  const sets = cols.map((c) => `${c} = ?`).join(', ') + extraSet;
  const params = cols.map((c) => (typeof values[c] === 'boolean' ? Number(values[c]) : values[c]));
  ctx.db.prepare(`UPDATE ${table} SET ${sets} WHERE ${keyColumn} = ?`).run(...params, keyValue);
}

const getProfile = (ctx) => ({ data: publicUser(ctx.db.prepare('SELECT * FROM users WHERE id = ?').get(ctx.user.id)) });

function putProfile(ctx) {
  const v = check(ctx.body, profileSchema, { partial: true });
  if (v.email && ctx.db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(v.email, ctx.user.id)) {
    throw E.conflict('EMAIL_TAKEN', 'Email sudah dipakai akun lain.');
  }
  updateColumns(ctx, 'users', 'id', ctx.user.id, v, `, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`);
  audit(ctx, 'profile.update', 'user', ctx.user.id, { fields: Object.keys(v) });
  return getProfile(ctx);
}

const getStore = (ctx) => ({ data: loadStore(ctx.db, ctx.user.id) });

function putStore(ctx) {
  const v = check(ctx.body, storeSchema, { partial: true });
  const current = loadStore(ctx.db, ctx.user.id);
  const open = v.open_time || current.open_time;
  const close = v.close_time || current.close_time;
  if (open >= close) throw E.validation({ close_time: 'Jam tutup harus setelah jam buka.' });
  updateColumns(ctx, 'stores', 'user_id', ctx.user.id, v);
  audit(ctx, 'store.update', 'store', current.id, { fields: Object.keys(v) });
  return getStore(ctx);
}

const getSettings = (ctx) => ({ data: loadSettings(ctx.db, ctx.user.id) });

function putSettings(ctx) {
  const v = check(ctx.body, settingsSchema, { partial: true });
  updateColumns(ctx, 'user_settings', 'user_id', ctx.user.id, v);
  audit(ctx, 'settings.update', 'user', ctx.user.id, v);
  return getSettings(ctx);
}

const fmtNotif = (n) => ({
  id: n.id, type: n.type, icon: n.icon, color: n.color, title: n.title, body: n.body,
  is_read: n.is_read === 1, created_at: n.created_at,
});

function listNotifications(ctx) {
  const limit = Math.min(100, Math.max(1, parseInt(ctx.query.limit, 10) || 30));
  const unreadOnly = ctx.query.unread === '1';
  const rows = ctx.db
    .prepare(`SELECT * FROM notifications WHERE user_id = ? ${unreadOnly ? 'AND is_read = 0' : ''}
              ORDER BY created_at DESC, id DESC LIMIT ?`)
    .all(ctx.user.id, limit);
  const unread = ctx.db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0').get(ctx.user.id).n;
  return { data: rows.map(fmtNotif), meta: { unread_count: unread } };
}

function readNotification(ctx) {
  const r = ctx.db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(Number(ctx.params.id), ctx.user.id);
  if (!r.changes) throw E.notFound('Notifikasi tidak ditemukan.');
  return { data: { read: true } };
}

function readAllNotifications(ctx) {
  const r = ctx.db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(ctx.user.id);
  return { data: { updated: r.changes } };
}

const FAQ = [
  { q: 'Apa itu HPP?', a: 'HPP (Harga Pokok Penjualan) adalah total biaya yang dikeluarkan untuk memproduksi suatu produk.' },
  { q: 'Bagaimana cara menghitung HPP?', a: 'Masuk ke menu "Hitung HPP", isi nama produk dan jumlah porsi, tambahkan bahan baku serta biaya tambahan, lalu isi harga jual. Total HPP dibagi jumlah porsi menjadi HPP per porsi.' },
  { q: 'Berapa margin keuntungan yang ideal?', a: 'Untuk warung makanan, margin 40-70% umumnya sehat. Margin di bawah 30% perlu dievaluasi: naikkan harga jual atau tekan biaya bahan.' },
  { q: 'Apakah data saya aman?', a: 'Password disimpan dalam bentuk hash, setiap akun hanya dapat melihat datanya sendiri, dan aktivitas penting tercatat dalam log.' },
];

const GUIDE = [
  { title: 'Hitung HPP Produk', text: 'Buka menu Hitung HPP, isi data produk, tambah bahan, lalu simpan.' },
  { title: 'Kelola Produk', text: 'Di menu Daftar Produk kamu bisa melihat, mengubah, atau menghapus produk.' },
  { title: 'Catat Penjualan', text: 'Tekan tombol Catat Terjual pada kartu produk agar laporan dan grafik terisi.' },
  { title: 'Analisa Keuntungan', text: 'Menu Laporan menampilkan grafik HPP bulanan dan produk paling untung.' },
  { title: 'Export Data', text: 'Unduh laporan PDF atau CSV dari menu Laporan untuk arsip.' },
];

function help(ctx) {
  return {
    data: {
      faq: FAQ,
      guide: GUIDE,
      contacts: {
        whatsapp: getAppSetting(ctx.db, 'contact_whatsapp'),
        email: getAppSetting(ctx.db, 'contact_email'),
        instagram: getAppSetting(ctx.db, 'contact_instagram'),
        website: getAppSetting(ctx.db, 'contact_website'),
      },
    },
  };
}

function register(router) {
  router.get('/api/profile', ANY, getProfile);
  router.put('/api/profile', ANY, putProfile);
  router.get('/api/store', USER, getStore);
  router.put('/api/store', USER, putStore);
  router.get('/api/settings', ANY, getSettings);
  router.put('/api/settings', ANY, putSettings);
  router.get('/api/notifications', ANY, listNotifications);
  router.post('/api/notifications/read-all', ANY, readAllNotifications);
  router.post('/api/notifications/:id/read', ANY, readNotification);
  router.get('/api/help', ANY, help);
}

module.exports = { register, fmtNotif };
