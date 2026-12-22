'use strict';
const { Op } = require('sequelize');
const { User, Category, Product, ProductCost, HppHistory, sequelize } = require('../models');
const { calculate, calculateChecked, productItemSchema } = require('../lib/hpp');
const { check, likePattern } = require('../lib/validate');
const { E } = require('../lib/errors');
const { audit, idParam } = require('../lib/http');

const { normalizeIcon } = require('../lib/icons');
const { notifyUser, notifyAdmins } = require('../lib/notify');

const productSchema = {
  name: { type: 'string', required: true, max: 191, label: 'Nama produk' },
  emoji: { type: 'string', allowEmpty: true, max: 32, label: 'Ikon' },
  category_id: { type: 'int', min: 1, label: 'Kategori' },
  portions: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah porsi' },
  selling_price: { type: 'money', required: true, label: 'Harga jual' },
  target_margin: { type: 'number', label: 'Target margin' },
  items: { type: 'array', required: true, max: 200, of: productItemSchema, label: 'Daftar biaya' },
};

const include = (withOwner = false) => [
  { model: Category, as: 'category', attributes: ['id', 'name'] },
  { model: ProductCost, as: 'items' },
  { model: HppHistory, as: 'history' },
  ...(withOwner ? [{ model: User, attributes: ['id', 'name', 'email'] }] : []),
];

/** Pemilik hanya menyentuh produknya sendiri. Admin boleh menyentuh produk siapa pun. */
const ownScope = (req) => (req.user.role === 'admin' ? {} : { user_id: req.user.id });
const detailOrder = () => [
  [{ model: HppHistory, as: 'history' }, 'created_at', 'DESC'],
  [{ model: ProductCost, as: 'items' }, 'sort_order', 'ASC'],
];

const SORTS = {
  newest: () => [['created_at', 'DESC'], ['id', 'DESC']],
  margin_desc: () => [['margin_percent', 'DESC'], ['id', 'DESC']],
  margin_asc: () => [['margin_percent', 'ASC'], ['id', 'DESC']],
  name: () => [['name', 'ASC'], ['id', 'ASC']],
  best_selling: () => [[sequelize.literal('(SELECT COALESCE(SUM(`s`.`quantity`), 0) FROM `sales` AS `s` WHERE `s`.`product_id` = `Product`.`id`)'), 'DESC'], ['id', 'DESC']],
};

/** Validasi body produk dan hitung HPP-nya. */
async function parseProduct(body) {
  const v = check({ ...body, category_id: body.category_id || undefined }, productSchema);
  if (v.category_id && !(await Category.findByPk(v.category_id))) throw E.validation({ category_id: 'Kategori tidak ditemukan.' });
  const calc = calculate({ portions: v.portions, items: v.items, selling_price: v.selling_price, target_margin: v.target_margin ?? 50 });
  const values = {
    category_id: v.category_id ?? null, name: v.name, emoji: normalizeIcon(v.emoji), portions: v.portions, selling_price: v.selling_price,
    total_bahan: calc.total_bahan, total_biaya: calc.total_biaya, hpp_total: calc.hpp_total,
    hpp_per_portion: calc.hpp_per_portion, profit_per_portion: calc.profit_per_portion, margin_percent: calc.margin_percent,
  };
  return { values, items: v.items, calc };
}
const costRows = (productId, items) => items.map((x, i) => ({ product_id: productId, kind: x.kind, name: x.name, emoji: x.emoji || '', amount: x.amount, sort_order: i }));
const historyRow = (productId, values, calc) => ({ product_id: productId, hpp_per_portion: calc.hpp_per_portion, selling_price: values.selling_price, margin_percent: calc.margin_percent });

async function list(req, res) {
  const where = { deleted_at: null };
  if (req.user.role === 'user') where.user_id = req.user.id;
  if (req.query.q) where.name = { [Op.like]: likePattern(req.query.q) };
  if (Number.isInteger(Number(req.query.category_id)) && Number(req.query.category_id) > 0) where.category_id = Number(req.query.category_id);
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const order = (SORTS[req.query.sort] || SORTS.newest)();
  const { count, rows } = await Product.findAndCountAll({
    where, include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }], order, limit: pageSize, offset: (page - 1) * pageSize,
  });
  res.json({ data: rows, meta: { page, limit: pageSize, total: count, pages: Math.ceil(count / pageSize) } });
}

async function detail(req, res) {
  const where = { id: idParam(req), deleted_at: null };
  if (req.user.role === 'user') where.user_id = req.user.id;
  const row = await Product.findOne({ where, include: include(req.user.role === 'admin'), order: detailOrder() });
  if (!row) throw E.notFound('Produk tidak ditemukan.');
  res.json({ data: row });
}

async function create(req, res) {
  const { values, items, calc } = await parseProduct(req.body);
  const product = await sequelize.transaction(async (t) => {
    const p = await Product.create({ ...values, stock: values.portions, user_id: req.user.id }, { transaction: t });
    await ProductCost.bulkCreate(costRows(p.id, items), { transaction: t });
    await HppHistory.create(historyRow(p.id, values, calc), { transaction: t });
    return p;
  });
  await audit(req, 'product.create', 'product', product.id);
  await notifyAdmins({
    type: 'product_created', icon: 'box', color: 'green', title: `Produk baru: ${product.name}`,
    body: `${req.user.name} menambahkan produk baru.\n\nProduk: ${product.name}\nHarga jual: Rp ${new Intl.NumberFormat('id-ID').format(Number(product.selling_price))}\nHPP per porsi: Rp ${new Intl.NumberFormat('id-ID').format(Math.round(Number(product.hpp_per_portion)))}\nMargin: ${String(product.margin_percent ?? '-').replace('.', ',')}%\nPorsi: ${product.portions}`,
  }, { pref: 'notif_admin_product_new', excludeId: req.user.id });
  res.status(201).json({ data: product });
}

async function update(req, res) {
  const p = await Product.findOne({ where: { id: idParam(req), ...ownScope(req), deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  const { values, items, calc } = await parseProduct(req.body);
  const before = { margin: p.margin_percent, hpp: Number(p.hpp_per_portion), price: Number(p.selling_price) };
  await sequelize.transaction(async (t) => {
    await p.update({ ...values, updated_at: new Date() }, { transaction: t });
    await ProductCost.destroy({ where: { product_id: p.id }, transaction: t });
    await ProductCost.bulkCreate(costRows(p.id, items), { transaction: t });
    await HppHistory.create(historyRow(p.id, values, calc), { transaction: t });
  });
  await audit(req, 'product.update', 'product', p.id);
  await notifyAdmins({
    type: 'product_updated', icon: 'box', color: 'orange', title: `Produk diubah: ${p.name}`,
    body: `${req.user.name} mengubah produk.\n\nProduk: ${p.name}\nHarga jual: Rp ${new Intl.NumberFormat('id-ID').format(before.price)} → Rp ${new Intl.NumberFormat('id-ID').format(Number(values.selling_price))}\nHPP per porsi: Rp ${new Intl.NumberFormat('id-ID').format(Math.round(before.hpp))} → Rp ${new Intl.NumberFormat('id-ID').format(Math.round(Number(calc.hpp_per_portion)))}\nMargin: ${String(before.margin ?? '-').replace('.', ',')}% → ${String(calc.margin_percent ?? '-').replace('.', ',')}%`,
  }, { pref: 'notif_admin_product_edit', excludeId: req.user.id });
  if (before.margin !== calc.margin_percent || before.hpp !== Number(calc.hpp_per_portion)) {
    const pct = (x) => (x === null || x === undefined ? '-' : `${String(x).replace('.', ',')}%`);
    const rp = (n) => `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(n))}`;
    const down = (calc.margin_percent ?? 0) < (before.margin ?? 0);
    await notifyUser(p.user_id, 'notif_hpp', {
      type: 'hpp_changed', icon: 'chart', color: down ? 'red' : 'green', title: `Margin ${p.name} ${down ? 'turun' : 'berubah'}`,
      body: `Margin: ${pct(before.margin)} → ${pct(calc.margin_percent)}\nHPP per porsi: ${rp(before.hpp)} → ${rp(calc.hpp_per_portion)}\nHarga jual: ${rp(before.price)} → ${rp(values.selling_price)}`,
    });
  }
  res.json({ data: await Product.findByPk(p.id, { include: include(req.user.role === 'admin'), order: detailOrder() }) });
}

/** Tambah stok porsi secara manual (misal setelah masak lagi). */
async function addStock(req, res) {
  const v = check(req.body, { quantity: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah porsi' } });
  const p = await Product.findOne({ where: { id: idParam(req), user_id: req.user.id, deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  await p.increment('stock', { by: v.quantity });
  await p.reload();
  await audit(req, 'product.stock_add', 'product', p.id);
  await notifyAdmins({ type: 'product_stock', icon: 'box', color: 'blue', title: `Stok ditambah: ${p.name}`, body: `${req.user.name} menambah stok ${p.name} sebanyak ${v.quantity} porsi.\nSisa porsi sekarang: ${p.stock}` }, { pref: 'notif_admin_product_edit', excludeId: req.user.id });
  res.json({ data: p });
}

async function remove(req, res) {
  const p = await Product.findOne({ where: { id: idParam(req), ...ownScope(req), deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  await p.update({ deleted_at: new Date() });
  await audit(req, 'product.delete', 'product', p.id);
  await notifyAdmins({ type: 'product_deleted', icon: 'trash', color: 'red', title: `Produk dihapus: ${p.name}`, body: `${req.user.name} menghapus produk "${p.name}".` }, { pref: 'notif_admin_product_edit', excludeId: req.user.id });
  res.json({ data: { deleted: true } });
}

/** Hitung HPP tanpa menyimpan. */
const calculateOnly = (req, res) => res.json({ data: calculateChecked(req.body) });

/** Khusus admin: semua produk dari semua pengguna. */
async function adminList(req, res) {
  const where = { deleted_at: null };
  if (req.query.q) where.name = { [Op.like]: likePattern(req.query.q) };
  res.json({ data: await Product.findAll({
    where, include: [{ model: User, attributes: ['id', 'name', 'email'] }, { model: Category, as: 'category' }], order: [['created_at', 'DESC'], ['id', 'DESC']], limit: 200,
  }) });
}

module.exports = { addStock, list, detail, create, update, remove, calculateOnly, adminList };
