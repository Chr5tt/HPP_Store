'use strict';
const express = require('express');
const { Op } = require('sequelize');
const { User, Session, Store, UserSetting, Category, Product, ProductCost, HppHistory, Sale, Notification, AuditLog, AppSetting, sequelize } = require('../models');
const { hashPassword, verifyPassword, needsRehash, dummyVerify, newToken, hashToken, randomPassword, RateLimiter } = require('../lib/security');
const { calculate, calculateChecked, productItemSchema } = require('../lib/hpp');
const { check, checkPasswordPolicy, likePattern } = require('../lib/validate');
const { E, HttpError } = require('../lib/errors');
const { PdfDoc } = require('../lib/pdf');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();
const SESSION_HOURS = 168;
const DEFAULT_EMOJI = '🍽️';

// ---------- Helper ----------

const safeUser = (u) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, address: u.address, role: u.role, status: u.status,
  must_change_password: Boolean(u.must_change_password), created_at: u.created_at, last_login_at: u.last_login_at,
});

/** Catat audit. Kegagalan mencatat tidak boleh menggagalkan aksi yang sudah berhasil. */
async function audit(req, action, entity = null, entityId = null, meta = null) {
  try {
    await AuditLog.create({ user_id: req.user?.id || null, actor_email: req.user?.email || null, action, entity, entity_id: entityId, ip: (req.ip || '').slice(0, 64), meta: meta ? JSON.stringify(meta) : null });
  } catch (e) { console.error('Gagal mencatat audit:', e.message); }
}

const limit = (limiter, message) => (req, res, next) => {
  const r = limiter.consume(req.ip || 'unknown');
  next(r.allowed ? undefined : E.tooMany(message, r.retryAfter));
};
const loginLimiter = new RateLimiter(30, 15 * 60_000);
const registerLimiter = new RateLimiter(10, 60 * 60_000);

async function createSession(user, req, transaction) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000);
  await Session.create({
    user_id: user.id, token_hash: hashToken(token), expires_at: expiresAt,
    ip: (req.ip || '').slice(0, 64), user_agent: (req.get('user-agent') || '').slice(0, 500),
  }, { transaction });
  return { token, expiresAt };
}
const setSessionCookie = (res, token, expiresAt) => res.cookie('sid', token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', expires: expiresAt, path: '/' });

function idParam(req) {
  if (!/^\d{1,10}$/.test(String(req.params.id))) throw E.notFound();
  return Number(req.params.id);
}

async function salesTotals(where = {}) {
  const row = await Sale.findOne({
    attributes: [
      [sequelize.literal('COALESCE(SUM(`quantity`), 0)'), 'units'],
      [sequelize.literal('COALESCE(SUM(`quantity` * `unit_price`), 0)'), 'revenue'],
    ],
    where, raw: true,
  });
  return { units: Number(row?.units || 0), revenue: Number(row?.revenue || 0) };
}

const productInclude = () => [
  { model: Category, as: 'category', attributes: ['id', 'name'] },
  { model: ProductCost, as: 'items' },
  { model: HppHistory, as: 'history' },
];
const productDetailOrder = () => [
  [{ model: HppHistory, as: 'history' }, 'created_at', 'DESC'],
  [{ model: ProductCost, as: 'items' }, 'sort_order', 'ASC'],
];

const productSchema = {
  name: { type: 'string', required: true, max: 191, label: 'Nama produk' },
  emoji: { type: 'string', allowEmpty: true, max: 32, label: 'Emoji' },
  category_id: { type: 'int', min: 1, label: 'Kategori' },
  portions: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah porsi' },
  selling_price: { type: 'money', required: true, label: 'Harga jual' },
  target_margin: { type: 'number', label: 'Target margin' },
  items: { type: 'array', required: true, max: 200, of: productItemSchema, label: 'Daftar biaya' },
};

/** Validasi body produk dan hitung HPP-nya. */
async function parseProduct(body) {
  const v = check({ ...body, category_id: body.category_id || undefined }, productSchema);
  if (v.category_id && !(await Category.findByPk(v.category_id))) throw E.validation({ category_id: 'Kategori tidak ditemukan.' });
  const calc = calculate({ portions: v.portions, items: v.items, selling_price: v.selling_price, target_margin: v.target_margin ?? 50 });
  const values = {
    category_id: v.category_id ?? null, name: v.name, emoji: v.emoji || DEFAULT_EMOJI, portions: v.portions, selling_price: v.selling_price,
    total_bahan: calc.total_bahan, total_biaya: calc.total_biaya, hpp_total: calc.hpp_total,
    hpp_per_portion: calc.hpp_per_portion, profit_per_portion: calc.profit_per_portion, margin_percent: calc.margin_percent,
  };
  return { values, items: v.items, calc };
}
const costRows = (productId, items) => items.map((x, i) => ({ product_id: productId, kind: x.kind, name: x.name, emoji: x.emoji || '', amount: x.amount, sort_order: i }));

const PRODUCT_SORTS = {
  newest: () => [['created_at', 'DESC'], ['id', 'DESC']],
  margin_desc: () => [['margin_percent', 'DESC'], ['id', 'DESC']],
  margin_asc: () => [['margin_percent', 'ASC'], ['id', 'DESC']],
  name: () => [['name', 'ASC'], ['id', 'ASC']],
  best_selling: () => [[sequelize.literal('(SELECT COALESCE(SUM(`s`.`quantity`), 0) FROM `sales` AS `s` WHERE `s`.`product_id` = `Product`.`id`)'), 'DESC'], ['id', 'DESC']],
};

const csvCell = (v) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // cegah formula injection di Excel
  return `"${s.replace(/"/g, '""')}"`;
};

// ---------- Publik ----------

router.get('/health', async (req, res) => {
  let connected = true;
  try { await sequelize.authenticate(); } catch { connected = false; }
  res.status(connected ? 200 : 503).json({ data: { status: connected ? 'ok' : 'degraded', database: 'mysql', db_connected: connected, time: new Date().toISOString() } });
});

router.get('/public/config', async (req, res) => {
  const rows = await AppSetting.findAll({ where: { key: { [Op.in]: ['registration_open', 'contact_whatsapp', 'contact_email', 'contact_instagram', 'contact_website'] } } });
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ data: {
    app_name: 'WarungKu HPP',
    registration_open: s.registration_open !== undefined ? s.registration_open !== '0' : true,
    contact: { whatsapp: s.contact_whatsapp || '', email: s.contact_email || '', instagram: s.contact_instagram || '', website: s.contact_website || '' },
  } });
});

// ---------- Auth ----------

router.post('/auth/login', limit(loginLimiter, 'Terlalu banyak percobaan login. Coba lagi nanti.'), async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) throw new HttpError(422, 'VALIDATION_ERROR', 'Email dan password wajib diisi.');
  const invalid = () => new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
  if (password.length > 128) throw invalid();

  const user = await User.findOne({ where: { email } });
  if (!user) { await dummyVerify(password); throw invalid(); }
  if (user.locked_until && new Date(user.locked_until) > new Date()) throw new HttpError(429, 'ACCOUNT_LOCKED', 'Akun dikunci sementara.');
  if (!(await verifyPassword(password, user.password_hash))) {
    const attempts = Number(user.failed_attempts || 0) + 1;
    await user.update(attempts >= 5 ? { failed_attempts: 0, locked_until: new Date(Date.now() + 15 * 60_000) } : { failed_attempts: attempts });
    throw invalid();
  }
  if (user.status !== 'active') throw new HttpError(403, 'ACCOUNT_DISABLED', 'Akun dinonaktifkan.');

  let session;
  await sequelize.transaction(async (t) => {
    const patch = { failed_attempts: 0, locked_until: null, last_login_at: new Date() };
    if (needsRehash(user.password_hash)) patch.password_hash = await hashPassword(password);
    await user.update(patch, { transaction: t });
    session = await createSession(user, req, t);
    await AuditLog.create({ user_id: user.id, actor_email: user.email, action: 'auth.login', entity: 'user', entity_id: user.id, ip: (req.ip || '').slice(0, 64) }, { transaction: t });
  });
  setSessionCookie(res, session.token, session.expiresAt);
  res.json({ data: { token: session.token, expires_at: session.expiresAt, user: safeUser(user) } });
});

router.post('/auth/logout', optionalAuth, requireAuth, async (req, res) => {
  await req.session.update({ revoked_at: new Date() });
  res.clearCookie('sid', { httpOnly: true, sameSite: 'strict', path: '/' });
  res.json({ data: { logged_out: true } });
});

router.get('/auth/me', optionalAuth, requireAuth, async (req, res) => {
  const [store, settings, unread] = await Promise.all([
    Store.findOne({ where: { user_id: req.user.id } }),
    UserSetting.findByPk(req.user.id),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);
  res.json({ data: { user: safeUser(req.user), store, settings, unread_notifications: unread } });
});

const registerSchema = {
  name: { type: 'string', required: true, min: 2, max: 191, label: 'Nama' },
  email: { type: 'email', required: true, max: 191, label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, max: 50, label: 'Telepon' },
  store_name: { type: 'string', allowEmpty: true, max: 191, label: 'Nama toko' },
};
router.post('/auth/register', limit(registerLimiter, 'Terlalu banyak pendaftaran dari alamat ini. Coba lagi nanti.'), async (req, res) => {
  const v = check(req.body, registerSchema);
  checkPasswordPolicy(req.body.password, 'password');
  const setting = await AppSetting.findByPk('registration_open');
  if (setting?.value === '0') throw new HttpError(403, 'REGISTRATION_CLOSED', 'Pendaftaran ditutup.');
  if (await User.findOne({ where: { email: v.email } })) throw E.conflict('EMAIL_TAKEN', 'Email sudah terdaftar.');

  const password_hash = await hashPassword(req.body.password);
  let session;
  const user = await sequelize.transaction(async (t) => {
    const u = await User.create({ name: v.name, email: v.email, phone: v.phone || '', address: '', password_hash, role: 'user', status: 'active' }, { transaction: t });
    await Store.create({ user_id: u.id, name: v.store_name || `Warung ${v.name.split(' ')[0]}` }, { transaction: t });
    await UserSetting.create({ user_id: u.id }, { transaction: t });
    session = await createSession(u, req, t);
    return u;
  });
  setSessionCookie(res, session.token, session.expiresAt);
  res.status(201).json({ data: { token: session.token, expires_at: session.expiresAt, user: safeUser(user) } });
});

router.post('/auth/change-password', optionalAuth, requireAuth, async (req, res) => {
  const old = String(req.body.current_password || '');
  const fresh = String(req.body.new_password || '');
  if (!(await verifyPassword(old, req.user.password_hash))) throw new HttpError(422, 'INVALID_PASSWORD', 'Password lama salah.');
  checkPasswordPolicy(fresh, 'new_password');
  if (fresh === old) throw E.validation({ new_password: 'Password baru harus berbeda dari password lama.' });
  if (req.body.confirm_password !== undefined && req.body.confirm_password !== fresh) throw E.validation({ confirm_password: 'Konfirmasi password tidak cocok.' });
  await req.user.update({ password_hash: await hashPassword(fresh), must_change_password: false, updated_at: new Date() });
  await Session.update({ revoked_at: new Date() }, { where: { user_id: req.user.id, id: { [Op.ne]: req.session.id }, revoked_at: null } });
  res.json({ data: { changed: true } });
});

// ---------- Profil, toko, pengaturan, notifikasi ----------

router.get('/profile', optionalAuth, requireAuth, (req, res) => res.json({ data: safeUser(req.user) }));

router.put('/profile', optionalAuth, requireAuth, async (req, res) => {
  const v = check(req.body, {
    name: { type: 'string', min: 2, max: 191, label: 'Nama' },
    email: { type: 'email', max: 191, label: 'Email' },
    phone: { type: 'phone', allowEmpty: true, max: 50, label: 'Telepon' },
    address: { type: 'string', allowEmpty: true, max: 500, label: 'Alamat' },
  }, { partial: true });
  if (v.email && await User.findOne({ where: { email: v.email, id: { [Op.ne]: req.user.id } } })) throw E.conflict('EMAIL_TAKEN', 'Email sudah digunakan.');
  await req.user.update({ ...v, updated_at: new Date() });
  res.json({ data: safeUser(req.user) });
});

router.get('/store', optionalAuth, requireRole('user'), async (req, res) => {
  res.json({ data: await Store.findOne({ where: { user_id: req.user.id } }) });
});

router.put('/store', optionalAuth, requireRole('user'), async (req, res) => {
  const store = await Store.findOne({ where: { user_id: req.user.id } });
  if (!store) throw E.notFound('Data toko tidak ditemukan.');
  const v = check(req.body, {
    name: { type: 'string', max: 191, label: 'Nama toko' },
    open_time: { type: 'time', label: 'Jam buka' },
    close_time: { type: 'time', label: 'Jam tutup' },
    address: { type: 'string', allowEmpty: true, max: 500, label: 'Alamat' },
  }, { partial: true });
  if ((v.open_time || v.close_time) && (v.open_time ?? store.open_time) >= (v.close_time ?? store.close_time)) {
    throw E.validation({ close_time: 'Jam tutup harus setelah jam buka.' }, 'Jam tutup harus setelah jam buka.');
  }
  await store.update(v);
  res.json({ data: store });
});

router.get('/settings', optionalAuth, requireAuth, async (req, res) => {
  res.json({ data: await UserSetting.findByPk(req.user.id) });
});

router.put('/settings', optionalAuth, requireAuth, async (req, res) => {
  const bool = { type: 'bool' };
  const v = check(req.body, {
    notif_orders: bool, notif_hpp: bool, notif_weekly: bool, notif_promo: bool, dark_mode: bool, animations: bool, click_sound: bool,
    language: { type: 'enum', values: ['id', 'en'], label: 'Bahasa' },
  }, { partial: true });
  const [row] = await UserSetting.findOrCreate({ where: { user_id: req.user.id }, defaults: { user_id: req.user.id } });
  await row.update(v);
  res.json({ data: row });
});

router.get('/notifications', optionalAuth, requireAuth, async (req, res) => {
  const where = { user_id: req.user.id };
  if (req.query.unread === '1') where.is_read = false;
  const rows = await Notification.findAll({ where, order: [['created_at', 'DESC'], ['id', 'DESC']], limit: Math.min(100, Number(req.query.limit) || 30) });
  const unread = await Notification.count({ where: { user_id: req.user.id, is_read: false } });
  res.json({ data: rows, meta: { unread_count: unread } });
});

router.post('/notifications/read-all', optionalAuth, requireAuth, async (req, res) => {
  const [updated] = await Notification.update({ is_read: true }, { where: { user_id: req.user.id, is_read: false } });
  res.json({ data: { updated } });
});

router.post('/notifications/:id/read', optionalAuth, requireAuth, async (req, res) => {
  const [n] = await Notification.update({ is_read: true }, { where: { id: idParam(req), user_id: req.user.id } });
  if (!n) throw E.notFound('Notifikasi tidak ditemukan.');
  res.json({ data: { read: true } });
});

// ---------- Produk, HPP, penjualan ----------

router.get('/categories', optionalAuth, requireAuth, async (req, res) => {
  res.json({ data: await Category.findAll({ where: { is_active: true }, order: [['sort_order', 'ASC'], ['name', 'ASC']] }) });
});

router.get('/products', optionalAuth, requireAuth, async (req, res) => {
  const where = { deleted_at: null };
  if (req.user.role === 'user') where.user_id = req.user.id;
  if (req.query.q) where.name = { [Op.like]: likePattern(req.query.q) };
  if (Number.isInteger(Number(req.query.category_id)) && Number(req.query.category_id) > 0) where.category_id = Number(req.query.category_id);
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const order = (PRODUCT_SORTS[req.query.sort] || PRODUCT_SORTS.newest)();
  const { count, rows } = await Product.findAndCountAll({
    where, include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }], order, limit: pageSize, offset: (page - 1) * pageSize,
  });
  res.json({ data: rows, meta: { page, limit: pageSize, total: count, pages: Math.ceil(count / pageSize) } });
});

router.get('/products/:id', optionalAuth, requireAuth, async (req, res) => {
  const where = { id: idParam(req), deleted_at: null };
  if (req.user.role === 'user') where.user_id = req.user.id;
  const row = await Product.findOne({ where, include: productInclude(), order: productDetailOrder() });
  if (!row) throw E.notFound('Produk tidak ditemukan.');
  res.json({ data: row });
});

router.post('/hpp/calculate', optionalAuth, requireAuth, (req, res) => {
  res.json({ data: calculateChecked(req.body) });
});

router.post('/products', optionalAuth, requireRole('user'), async (req, res) => {
  const { values, items, calc } = await parseProduct(req.body);
  const product = await sequelize.transaction(async (t) => {
    const p = await Product.create({ ...values, user_id: req.user.id }, { transaction: t });
    await ProductCost.bulkCreate(costRows(p.id, items), { transaction: t });
    await HppHistory.create({ product_id: p.id, hpp_per_portion: calc.hpp_per_portion, selling_price: values.selling_price, margin_percent: calc.margin_percent }, { transaction: t });
    return p;
  });
  await audit(req, 'product.create', 'product', product.id);
  res.status(201).json({ data: product });
});

router.put('/products/:id', optionalAuth, requireRole('user'), async (req, res) => {
  const p = await Product.findOne({ where: { id: idParam(req), user_id: req.user.id, deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  const { values, items, calc } = await parseProduct(req.body);
  await sequelize.transaction(async (t) => {
    await p.update({ ...values, updated_at: new Date() }, { transaction: t });
    await ProductCost.destroy({ where: { product_id: p.id }, transaction: t });
    await ProductCost.bulkCreate(costRows(p.id, items), { transaction: t });
    await HppHistory.create({ product_id: p.id, hpp_per_portion: calc.hpp_per_portion, selling_price: values.selling_price, margin_percent: calc.margin_percent }, { transaction: t });
  });
  await audit(req, 'product.update', 'product', p.id);
  res.json({ data: await Product.findByPk(p.id, { include: productInclude(), order: productDetailOrder() }) });
});

router.delete('/products/:id', optionalAuth, requireRole('user'), async (req, res) => {
  const p = await Product.findOne({ where: { id: idParam(req), user_id: req.user.id, deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  await p.update({ deleted_at: new Date() });
  await audit(req, 'product.delete', 'product', p.id);
  res.json({ data: { deleted: true } });
});

router.post('/products/:id/sales', optionalAuth, requireRole('user'), async (req, res) => {
  const p = await Product.findOne({ where: { id: idParam(req), user_id: req.user.id, deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  const v = check(req.body, {
    quantity: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah' },
    sold_at: { type: 'datetime', label: 'Tanggal penjualan' },
  });
  const sale = await Sale.create({
    user_id: req.user.id, product_id: p.id, quantity: v.quantity, unit_price: p.selling_price, unit_hpp: p.hpp_per_portion,
    sold_at: v.sold_at ? new Date(v.sold_at) : new Date(),
  });
  res.status(201).json({ data: sale });
});

router.get('/sales', optionalAuth, requireRole('user'), async (req, res) => {
  const rows = await Sale.findAll({
    where: { user_id: req.user.id }, include: [{ model: Product, as: 'product', attributes: ['name', 'emoji'] }],
    order: [['sold_at', 'DESC'], ['id', 'DESC']], limit: Math.min(200, Number(req.query.limit) || 50),
  });
  res.json({ data: rows });
});

router.get('/dashboard', optionalAuth, requireRole('user'), async (req, res) => {
  const [products, totals, unread] = await Promise.all([
    Product.count({ where: { user_id: req.user.id, deleted_at: null } }),
    salesTotals({ user_id: req.user.id }),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);
  res.json({ data: { products_count: products, total_sales: totals.units, unread_notifications: unread, total_revenue: totals.revenue } });
});

// ---------- Laporan ----------

router.get('/reports/summary', optionalAuth, requireRole('user'), async (req, res) => {
  const months = Math.min(24, Math.max(1, Number(req.query.months) || 6));
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  const rows = await Sale.findAll({
    where: { user_id: req.user.id, sold_at: { [Op.gte]: since } },
    attributes: ['quantity', 'unit_price', 'unit_hpp', 'sold_at'], order: [['sold_at', 'ASC']],
  });
  const summary = rows.reduce((a, r) => {
    a.units += Number(r.quantity);
    a.revenue += Number(r.quantity) * Number(r.unit_price);
    a.hpp += Number(r.quantity) * Number(r.unit_hpp);
    return a;
  }, { units: 0, revenue: 0, hpp: 0 });
  summary.profit = summary.revenue - summary.hpp;
  res.json({ data: { months, summary, sales: rows } });
});

router.get('/reports/export', optionalAuth, requireRole('user'), async (req, res) => {
  const rows = await Sale.findAll({
    where: { user_id: req.user.id }, include: [{ model: Product, as: 'product', attributes: ['name'] }], order: [['sold_at', 'DESC'], ['id', 'DESC']],
  });
  const calc = rows.map((r) => {
    const qty = Number(r.quantity), price = Number(r.unit_price), hpp = Number(r.unit_hpp);
    return { r, qty, price, hpp, revenue: qty * price, cost: qty * hpp, profit: qty * (price - hpp) };
  });

  if (req.query.format === 'pdf') {
    const rp = (n) => `Rp${new Intl.NumberFormat('id-ID').format(n)}`;
    const total = calc.reduce((a, c) => ({ revenue: a.revenue + c.revenue, profit: a.profit + c.profit }), { revenue: 0, profit: 0 });
    const pdf = new PdfDoc();
    pdf.text(45, 'Laporan Penjualan WarungKu HPP', { size: 16, bold: true }); pdf.gap(24);
    pdf.text(45, `Jumlah transaksi: ${rows.length}`); pdf.gap(14);
    pdf.text(45, `Omzet: ${rp(total.revenue)}   Laba: ${rp(total.profit)}`); pdf.gap(22);
    for (const c of calc.slice(0, 2000)) {
      pdf.ensure(16);
      pdf.text(45, `${new Date(c.r.sold_at).toLocaleDateString('id-ID')} | ${c.r.product?.name || '-'} | ${c.qty} x ${rp(c.price)}`, { size: 8 });
      pdf.gap(14);
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-warungku.pdf"');
    return res.send(pdf.build());
  }

  const header = ['Tanggal', 'Produk', 'Jumlah', 'Harga Satuan', 'HPP Satuan', 'Omzet', 'Total HPP', 'Laba'];
  const lines = [header.map(csvCell).join(',')];
  for (const c of calc) lines.push([c.r.sold_at, c.r.product?.name, c.qty, c.price, c.hpp, c.revenue, c.cost, c.profit].map(csvCell).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="laporan-warungku.csv"');
  res.send(`\uFEFF${lines.join('\r\n')}`);
});

// ---------- Admin ----------

const admin = [optionalAuth, requireRole('admin')];

router.get('/admin/stats', ...admin, async (req, res) => {
  const [users, products, totals] = await Promise.all([
    User.count({ where: { role: 'user' } }),
    Product.count({ where: { deleted_at: null } }),
    salesTotals(),
  ]);
  res.json({ data: { users, products, sales: totals.units, revenue: totals.revenue } });
});

router.get('/admin/users', ...admin, async (req, res) => {
  const where = {};
  if (['admin', 'user'].includes(req.query.role)) where.role = req.query.role;
  if (['active', 'disabled'].includes(req.query.status)) where.status = req.query.status;
  res.json({ data: await User.findAll({ where, attributes: { exclude: ['password_hash'] }, order: [['created_at', 'DESC'], ['id', 'DESC']] }) });
});

const adminUserSchema = {
  name: { type: 'string', min: 2, max: 191, label: 'Nama' },
  email: { type: 'email', max: 191, label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, max: 50, label: 'Telepon' },
  address: { type: 'string', allowEmpty: true, max: 500, label: 'Alamat' },
  role: { type: 'enum', values: ['admin', 'user'], label: 'Role' },
  status: { type: 'enum', values: ['active', 'disabled'], label: 'Status' },
};

router.post('/admin/users', ...admin, async (req, res) => {
  const v = check(req.body, {
    ...adminUserSchema,
    name: { ...adminUserSchema.name, required: true },
    email: { ...adminUserSchema.email, required: true },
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
});

router.put('/admin/users/:id', ...admin, async (req, res) => {
  const user = await User.findByPk(idParam(req));
  if (!user) throw E.notFound('Pengguna tidak ditemukan.');
  const v = check(req.body, adminUserSchema, { partial: true });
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
});

router.post('/admin/users/:id/reset-password', ...admin, async (req, res) => {
  const user = await User.findByPk(idParam(req));
  if (!user) throw E.notFound('Pengguna tidak ditemukan.');
  const password = randomPassword(12);
  await user.update({ password_hash: await hashPassword(password), must_change_password: true, failed_attempts: 0, locked_until: null, updated_at: new Date() });
  await Session.update({ revoked_at: new Date() }, { where: { user_id: user.id, revoked_at: null } });
  await audit(req, 'admin.password_reset', 'user', user.id);
  res.json({ data: { user: safeUser(user), temporary_password: password } });
});

router.post('/admin/categories', ...admin, async (req, res) => {
  const v = check(req.body, {
    name: { type: 'string', required: true, min: 2, max: 191, label: 'Nama kategori' },
    sort_order: { type: 'int', label: 'Urutan' },
  });
  const [row, created] = await Category.findOrCreate({ where: { name: v.name }, defaults: { is_active: true, sort_order: v.sort_order || 0 } });
  if (!created) throw E.conflict('CATEGORY_EXISTS', 'Kategori sudah ada.');
  res.status(201).json({ data: row });
});

router.post('/admin/notifications/broadcast', ...admin, async (req, res) => {
  const v = check(req.body, {
    title: { type: 'string', required: true, min: 2, max: 191, label: 'Judul' },
    body: { type: 'string', required: true, min: 2, max: 2000, label: 'Isi notifikasi' },
  });
  const users = await User.findAll({ where: { role: 'user', status: 'active' }, attributes: ['id'] });
  await Notification.bulkCreate(users.map((u) => ({ user_id: u.id, type: 'info', icon: '📢', color: 'blue', title: v.title, body: v.body, is_read: false })));
  await audit(req, 'admin.notification_broadcast', 'notification', null, { recipients: users.length });
  res.status(201).json({ data: { sent: users.length } });
});

router.get('/admin/products', ...admin, async (req, res) => {
  const where = { deleted_at: null };
  if (req.query.q) where.name = { [Op.like]: likePattern(req.query.q) };
  res.json({ data: await Product.findAll({
    where, include: [{ model: User, attributes: ['id', 'name', 'email'] }, { model: Category, as: 'category' }], order: [['created_at', 'DESC'], ['id', 'DESC']], limit: 200,
  }) });
});

router.get('/admin/audit-logs', ...admin, async (req, res) => {
  const where = {};
  if (req.query.action) where.action = { [Op.like]: `${likePattern(req.query.action).slice(1, -1)}%` };
  res.json({ data: await AuditLog.findAll({ where, order: [['created_at', 'DESC'], ['id', 'DESC']], limit: 200 }) });
});

const SETTING_KEYS = ['registration_open', 'contact_whatsapp', 'contact_email', 'contact_instagram', 'contact_website'];
router.put('/admin/app-settings', ...admin, async (req, res) => {
  for (const [key, raw] of Object.entries(req.body)) {
    if (!SETTING_KEYS.includes(key)) continue;
    // Boolean false atau "false" harus menutup pendaftaran; String(false) akan terbaca "terbuka".
    const value = key === 'registration_open' ? (['0', 'false', 'off'].includes(String(raw).toLowerCase()) ? '0' : '1') : String(raw ?? '').slice(0, 1000);
    await AppSetting.upsert({ key, value });
  }
  res.json({ data: { updated: true } });
});

module.exports = router;
