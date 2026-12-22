'use strict';
const { Op, QueryTypes } = require('sequelize');
const { User, Session, Store, UserSetting, Product, ProductCost, HppHistory, Sale, Notification, AuditLog, AppSetting, PasswordReset, DeletedUser, sequelize } = require('../models');
const { hashPassword, randomPassword } = require('../lib/security');
const { check, checkPasswordPolicy, likePattern } = require('../lib/validate');
const { E, HttpError } = require('../lib/errors');
const { safeUser, audit, idParam } = require('../lib/http');
const { salesTotals } = require('../lib/stats');
const { closeUser } = require('../lib/realtime');

const userSchema = {
  name: { type: 'string', min: 2, max: 191, label: 'Nama' },
  email: { type: 'email', max: 191, label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, max: 50, label: 'Telepon' },
  address: { type: 'string', allowEmpty: true, max: 500, label: 'Alamat' },
  role: { type: 'enum', values: ['admin', 'user'], label: 'Role' },
  status: { type: 'enum', values: ['active', 'disabled'], label: 'Status' },
};
const SETTING_KEYS = ['registration_open', 'contact_whatsapp', 'contact_email', 'contact_instagram', 'contact_website'];

async function stats(req, res) {
  const [users, products, totals] = await Promise.all([
    User.count({ where: { role: 'user' } }),
    Product.count({ where: { deleted_at: null } }),
    salesTotals(),
  ]);
  res.json({ data: { users, products, sales: totals.units, revenue: totals.revenue } });
}

async function listUsers(req, res) {
  const where = {};
  if (['admin', 'user'].includes(req.query.role)) where.role = req.query.role;
  if (['active', 'disabled'].includes(req.query.status)) where.status = req.query.status;
  res.json({ data: await User.findAll({ where, attributes: { exclude: ['password_hash'] }, order: [['created_at', 'DESC'], ['id', 'DESC']] }) });
}

/** Profil lengkap satu pengguna: akun, toko, dan ringkasan penjualan. */
async function getUser(req, res) {
  const user = await User.findByPk(idParam(req));
  if (!user) throw E.notFound('Pengguna tidak ditemukan.');
  const [store, products, totals] = await Promise.all([
    Store.findOne({ where: { user_id: user.id } }),
    Product.count({ where: { user_id: user.id, deleted_at: null } }),
    salesTotals({ user_id: user.id }),
  ]);
  res.json({ data: { user: safeUser(user), store, stats: { products, units: totals.units, revenue: totals.revenue } } });
}

/**
 * Data diagram dashboard admin: omzet harian seluruh toko dan produk terlaris.
 * tz = selisih menit zona waktu klien dari UTC (WIB = 420), supaya batas hari sesuai waktu klien.
 */
/** Dashboard admin versi baru: ?range=7d|30d|3m|1y&tz= (gabungan seluruh toko). */
async function dashboardOverview(req, res) {
  const { buildOverview, adminActivity } = require('../lib/dashboardData');
  const tz = Math.min(840, Math.max(-720, parseInt(req.query.tz, 10) || 0));
  const [data, activity] = await Promise.all([buildOverview({ range: String(req.query.range || '7d'), tz }), adminActivity()]);
  res.json({ data: { ...data, activity } });
}

async function overview(req, res) {
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const days = clamp(parseInt(req.query.days, 10) || 7, 1, 31);
  const tz = clamp(parseInt(req.query.tz, 10) || 0, -720, 840);
  const daily = await sequelize.query(
    `SELECT DATE_FORMAT(DATE_ADD(sold_at, INTERVAL :tz MINUTE), '%Y-%m-%d') AS day,
            COALESCE(SUM(quantity), 0) AS units,
            COALESCE(SUM(quantity * unit_price), 0) AS revenue,
            COALESCE(SUM(quantity * (unit_price - unit_hpp)), 0) AS profit
       FROM sales
      WHERE sold_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL :span DAY)
      GROUP BY day ORDER BY day`,
    { replacements: { tz, span: days + 1 }, type: QueryTypes.SELECT },
  );
  const top = await sequelize.query(
    `SELECT p.id, p.name, p.emoji, (p.deleted_at IS NOT NULL) AS deleted, COALESCE(SUM(s.quantity), 0) AS units
       FROM sales s JOIN products p ON p.id = s.product_id
      GROUP BY p.id, p.name, p.emoji, p.deleted_at ORDER BY units DESC, p.id LIMIT 5`,
    { type: QueryTypes.SELECT },
  );
  res.json({ data: {
    days,
    daily: daily.map((r) => ({ day: r.day, units: Number(r.units), revenue: Number(r.revenue), profit: Number(r.profit) })),
    top_products: top.map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, deleted: Boolean(Number(r.deleted)), units: Number(r.units) })),
  } });
}

async function createUser(req, res) {
  const v = check(req.body, {
    ...userSchema,
    name: { ...userSchema.name, required: true },
    email: { ...userSchema.email, required: true },
    store_name: { type: 'string', allowEmpty: true, max: 191, label: 'Nama toko' },
  });
  if (await User.findOne({ where: { email: v.email } })) throw E.conflict('EMAIL_TAKEN', 'Email sudah terdaftar.');
  const provided = req.body.password !== undefined && req.body.password !== null && req.body.password !== '';
  const password = provided ? String(req.body.password) : randomPassword();
  if (provided) checkPasswordPolicy(password, 'password');

  const role = v.role === 'admin' ? 'admin' : 'user';
  const password_hash = await hashPassword(password);
  const user = await sequelize.transaction(async (t) => {
    const u = await User.create({
      name: v.name, email: v.email, phone: v.phone || '', address: v.address || '', password_hash, role,
      status: v.status || 'active', must_change_password: !provided, failed_attempts: 0,
    }, { transaction: t });
    await UserSetting.create({ user_id: u.id }, { transaction: t });
    if (role === 'user') await Store.create({ user_id: u.id, name: v.store_name || `Warung ${v.name.split(' ')[0]}` }, { transaction: t });
    return u;
  });
  await audit(req, 'admin.user_create', 'user', user.id);
  res.status(201).json({ data: { user: safeUser(user), temporary_password: provided ? undefined : password } });
}

async function updateUser(req, res) {
  const user = await User.findByPk(idParam(req));
  if (!user) throw E.notFound('Pengguna tidak ditemukan.');
  const v = check(req.body, userSchema, { partial: true });
  if (v.email && await User.findOne({ where: { email: v.email, id: { [Op.ne]: user.id } } })) throw E.conflict('EMAIL_TAKEN', 'Email sudah digunakan.');
  if (user.id === req.user.id && ((v.role && v.role !== 'admin') || (v.status && v.status !== 'active'))) {
    throw new HttpError(422, 'SELF_LOCKOUT', 'Admin tidak dapat menurunkan atau menonaktifkan akun sendiri.');
  }
  const roleChanged = Boolean(v.role) && v.role !== user.role;
  await user.update({ ...v, updated_at: new Date() });
  if (user.role === 'user' && !(await Store.findOne({ where: { user_id: user.id } }))) {
    await Store.create({ user_id: user.id, name: `Warung ${user.name.split(' ')[0]}` });
  }
  if (roleChanged || v.status === 'disabled') await Session.update({ revoked_at: new Date() }, { where: { user_id: user.id, revoked_at: null } });
  await audit(req, 'admin.user_update', 'user', user.id, { fields: Object.keys(v) });
  res.json({ data: safeUser(user) });
}

async function resetPassword(req, res) {
  const user = await User.findByPk(idParam(req));
  if (!user) throw E.notFound('Pengguna tidak ditemukan.');
  const password = randomPassword(12);
  await user.update({ password_hash: await hashPassword(password), must_change_password: true, failed_attempts: 0, locked_until: null, updated_at: new Date() });
  await Session.update({ revoked_at: new Date() }, { where: { user_id: user.id, revoked_at: null } });
  await audit(req, 'admin.password_reset', 'user', user.id);
  res.json({ data: { user: safeUser(user), temporary_password: password } });
}

/** Hapus permanen akun pemilik warung beserta seluruh datanya. Akun admin harus diturunkan dulu. */
async function deleteUser(req, res) {
  const user = await User.findByPk(idParam(req));
  if (!user) throw E.notFound('Pengguna tidak ditemukan.');
  if (user.id === req.user.id) throw new HttpError(422, 'SELF_DELETE', 'Admin tidak dapat menghapus akun sendiri.');
  if (user.role === 'admin') throw new HttpError(422, 'ADMIN_DELETE', 'Akun admin tidak dapat dihapus. Ubah dulu menjadi pemilik warung.');
  const email = user.email;
  await sequelize.transaction(async (t) => {
    const where = { user_id: user.id };
    const productIds = (await Product.findAll({ where, attributes: ['id'], transaction: t })).map((p) => p.id);
    // Simpan ringkasan akun di tabel arsip sebelum datanya dihapus.
    const sales = await Sale.findAll({ where, attributes: ['quantity', 'unit_price', 'unit_hpp'], transaction: t });
    const store = await Store.findOne({ where, attributes: ['name'], transaction: t });
    await DeletedUser.create({
      original_id: user.id, name: user.name, email: user.email, phone: user.phone || '', role: user.role, store_name: store?.name || '',
      product_count: productIds.length, sale_count: sales.length,
      units_sold: sales.reduce((a, s) => a + Number(s.quantity), 0),
      revenue: sales.reduce((a, s) => a + Number(s.quantity) * Number(s.unit_price), 0),
      profit: sales.reduce((a, s) => a + Number(s.quantity) * (Number(s.unit_price) - Number(s.unit_hpp)), 0),
      registered_at: user.created_at, deleted_by: req.user.id, deleted_by_email: req.user.email,
    }, { transaction: t });
    await Sale.destroy({ where, transaction: t });
    if (productIds.length) {
      await ProductCost.destroy({ where: { product_id: productIds }, transaction: t });
      await HppHistory.destroy({ where: { product_id: productIds }, transaction: t });
    }
    await Product.destroy({ where, transaction: t });
    await Notification.destroy({ where, transaction: t });
    await Session.destroy({ where, transaction: t });
    await PasswordReset.destroy({ where, transaction: t });
    await Store.destroy({ where, transaction: t });
    await UserSetting.destroy({ where, transaction: t });
    // Riwayat audit tetap disimpan (email pelaku masih tercatat), hanya tautan ke akunnya dilepas.
    await AuditLog.update({ user_id: null }, { where, transaction: t });
    await user.destroy({ transaction: t });
  });
  closeUser(user.id);
  await audit(req, 'admin.user_delete', 'user', user.id, { email });
  res.json({ data: { deleted: true } });
}

async function auditLogs(req, res) {
  const where = {};
  if (req.query.action) where.action = { [Op.like]: `${likePattern(req.query.action).slice(1, -1)}%` };
  res.json({ data: await AuditLog.findAll({ where, order: [['created_at', 'DESC'], ['id', 'DESC']], limit: 200 }) });
}

async function updateAppSettings(req, res) {
  for (const [key, raw] of Object.entries(req.body)) {
    if (!SETTING_KEYS.includes(key)) continue;
    // Boolean false atau "false" harus menutup pendaftaran; String(false) akan terbaca "terbuka".
    const value = key === 'registration_open' ? (['0', 'false', 'off'].includes(String(raw).toLowerCase()) ? '0' : '1') : String(raw ?? '').slice(0, 1000);
    await AppSetting.upsert({ key, value });
  }
  res.json({ data: { updated: true } });
}

module.exports = { stats, overview, dashboardOverview, listUsers, getUser, createUser, updateUser, deleteUser, resetPassword, auditLogs, updateAppSettings };
