'use strict';
const { User, Notification } = require('../models');
const { check } = require('../lib/validate');
const { E } = require('../lib/errors');
const { audit, idParam } = require('../lib/http');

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

/** Khusus admin: kirim ke semua User aktif. */
async function broadcast(req, res) {
  const v = check(req.body, {
    title: { type: 'string', required: true, min: 2, max: 191, label: 'Judul' },
    body: { type: 'string', required: true, min: 2, max: 2000, label: 'Isi notifikasi' },
  });
  const users = await User.findAll({ where: { role: 'user', status: 'active' }, attributes: ['id'] });
  await Notification.bulkCreate(users.map((u) => ({ user_id: u.id, type: 'info', icon: '📢', color: 'blue', title: v.title, body: v.body, is_read: false })));
  await audit(req, 'admin.notification_broadcast', 'notification', null, { recipients: users.length });
  res.status(201).json({ data: { sent: users.length } });
}

module.exports = { list, readAll, readOne, broadcast };
