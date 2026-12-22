'use strict';
const { User, Notification, UserSetting } = require('../models');
const { check } = require('../lib/validate');
const { E } = require('../lib/errors');
const { audit, idParam } = require('../lib/http');
const { emitUser } = require('../lib/realtime');

async function list(req, res) {
  const where = { user_id: req.user.id };
  if (req.query.unread === '1') where.is_read = false;
  const rows = await Notification.findAll({ where, order: [['created_at', 'DESC'], ['id', 'DESC']], limit: Math.min(100, Number(req.query.limit) || 30) });
  const unread = await Notification.count({ where: { user_id: req.user.id, is_read: false } });
  res.json({ data: rows, meta: { unread_count: unread } });
}

async function readAll(req, res) {
  const [updated] = await Notification.update({ is_read: true }, { where: { user_id: req.user.id, is_read: false } });
  res.json({ data: { updated } });
}

async function readOne(req, res) {
  const [n] = await Notification.update({ is_read: true }, { where: { id: idParam(req), user_id: req.user.id } });
  if (!n) throw E.notFound('Notifikasi tidak ditemukan.');
  res.json({ data: { read: true } });
}

/** Hapus satu notifikasi milik pengguna yang sedang login. */
async function remove(req, res) {
  const n = await Notification.destroy({ where: { id: idParam(req), user_id: req.user.id } });
  if (!n) throw E.notFound('Notifikasi tidak ditemukan.');
  res.json({ data: { deleted: true } });
}

/** Khusus admin: kirim ke semua User aktif. */
async function broadcast(req, res) {
  const v = check(req.body, {
    title: { type: 'string', required: true, min: 2, max: 191, label: 'Judul' },
    body: { type: 'string', required: true, min: 2, max: 2000, label: 'Isi notifikasi' },
    kind: { type: 'enum', values: ['announcement', 'promo', 'direct'], label: 'Jenis pesan' },
    user_id: { type: 'int', min: 1, label: 'Penerima' },
  });
  const all = await User.findAll({ where: { role: 'user', status: 'active' }, attributes: ['id'] });
  // Pengumuman: semua pengguna aktif. Promo & tips: hanya yang mengaktifkan "Info promo" di Pengaturan > Preferensi.
  let users = all;
  if (v.kind === 'direct') {
    if (!v.user_id) throw E.validation({ user_id: 'Penerima wajib dipilih.' });
    users = all.filter((u) => u.id === v.user_id);
    if (!users.length) throw E.notFound('Pengguna penerima tidak ditemukan atau tidak aktif.');
  } else if (v.kind === 'promo') {
    const optedIn = new Set((await UserSetting.findAll({ where: { notif_promo: true }, attributes: ['user_id'] })).map((s) => s.user_id));
    users = all.filter((u) => optedIn.has(u.id));
  }
  const skipped = all.length - users.length;
  if (users.length) await Notification.bulkCreate(users.map((u) => ({ user_id: u.id, type: 'info', icon: 'megaphone', color: 'blue', title: v.title, body: v.body, is_read: false })));
  users.forEach((u) => emitUser(u.id, 'notifications'));
  await audit(req, 'admin.notification_broadcast', 'notification', null, { recipients: users.length, skipped });
  res.status(201).json({ data: { sent: users.length, skipped } });
}

module.exports = { list, readAll, readOne, remove, broadcast };
