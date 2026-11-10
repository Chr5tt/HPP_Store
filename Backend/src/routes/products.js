'use strict';
const { E } = require('../lib/errors');
const { check, pageParams, likePattern } = require('../lib/validate');
const { calculate, marginLevel } = require('../lib/hpp');
const { audit, notify } = require('../lib/services');
const { transaction } = require('../db');
const { ANY, USER } = require('../auth');

const MAX_AMOUNT = 1_000_000_000;

const itemSchema = {
  kind: { type: 'enum', values: ['bahan', 'biaya'], required: true, label: 'Jenis biaya' },
  name: { type: 'string', required: true, min: 1, max: 80, label: 'Nama item' },
  emoji: { type: 'string', allowEmpty: true, max: 16, label: 'Emoji item' },
  amount: { type: 'int', required: true, min: 0, max: MAX_AMOUNT, label: 'Nominal' },
};

const productSchema = {
  name: { type: 'string', required: true, min: 2, max: 80, label: 'Nama produk' },
  emoji: { type: 'string', max: 16, label: 'Emoji produk' },
  category_id: { type: 'int', min: 1, label: 'Kategori' },
  portions: { type: 'int', required: true, min: 1, max: 100000, label: 'Jumlah porsi' },
  selling_price: { type: 'int', required: true, min: 1, max: MAX_AMOUNT, label: 'Harga jual' },
  items: { type: 'array', required: true, min: 1, max: 100, of: itemSchema, label: 'Rincian biaya' },
};

const calcSchema = {
  portions: { type: 'int', required: true, min: 1, max: 100000, label: 'Jumlah porsi' },
  selling_price: { type: 'int', min: 0, max: MAX_AMOUNT, label: 'Harga jual' },
  target_margin: { type: 'int', min: 0, max: 95, label: 'Target margin' },
  items: { type: 'array', required: true, min: 0, max: 100, of: itemSchema, label: 'Rincian biaya' },
};

const saleSchema = {
  quantity: { type: 'int', required: true, min: 1, max: 100000, label: 'Jumlah terjual' },
  sold_at: { type: 'datetime', label: 'Waktu penjualan' },
};

const SORTS = {
  newest: 'p.id DESC',
  oldest: 'p.id ASC',
  name: 'p.name COLLATE NOCASE ASC',
  margin_desc: 'p.margin_percent DESC, p.id DESC',
  margin_asc: 'p.margin_percent ASC, p.id DESC',
  best_selling: 'units_sold DESC, p.id DESC',
};

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name,
         (SELECT COALESCE(SUM(s.quantity), 0) FROM sales s WHERE s.product_id = p.id) AS units_sold
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

function formatProduct(p) {
  return {
    id: p.id,
    name: p.name,
    emoji: p.emoji,
    category: p.category_id ? { id: p.category_id, name: p.category_name } : null,
    portions: p.portions,
    selling_price: p.selling_price,
    total_bahan: p.total_bahan,
    total_biaya: p.total_biaya,
    hpp_total: p.hpp_total,
    hpp_per_portion: p.hpp_per_portion,
    profit_per_portion: p.profit_per_portion,
    margin_percent: p.margin_percent,
    margin_level: marginLevel(p.margin_percent),
    units_sold: p.units_sold ?? 0,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

function findOwned(ctx, id) {
  const row = ctx.db
    .prepare(`${PRODUCT_SELECT} WHERE p.id = ? AND p.user_id = ? AND p.deleted_at IS NULL`)
    .get(id, ctx.user.id);
  if (!row) throw E.notFound('Produk tidak ditemukan.');
  return row;
}

function loadDetail(ctx, id) {
  const p = findOwned(ctx, id);
  const items = ctx.db
    .prepare('SELECT id, kind, name, emoji, amount FROM product_costs WHERE product_id = ? ORDER BY sort_order, id')
    .all(id);
  const history = ctx.db
    .prepare(`SELECT hpp_per_portion, selling_price, margin_percent, created_at FROM hpp_history
              WHERE product_id = ? ORDER BY id DESC LIMIT 20`)
    .all(id)
    .reverse();
  return { ...formatProduct(p), items, history };
}

function assertCategory(ctx, categoryId) {
  if (categoryId === undefined) return;
  const c = ctx.db.prepare('SELECT is_active FROM categories WHERE id = ?').get(categoryId);
  if (!c || c.is_active !== 1) throw E.validation({ category_id: 'Kategori tidak ditemukan atau tidak aktif.' });
}

function assertNameFree(ctx, name, exceptId = -1) {
  const dup = ctx.db
    .prepare('SELECT 1 FROM products WHERE user_id = ? AND name = ? COLLATE NOCASE AND deleted_at IS NULL AND id != ?')
    .get(ctx.user.id, name, exceptId);
  if (dup) throw E.conflict('PRODUCT_NAME_TAKEN', 'Nama produk sudah dipakai. Gunakan nama lain.');
}

function notifySaved(ctx, name, calc, isNew) {
  const margin = calc.margin_percent;
  notify(ctx.db, ctx.user.id, {
    type: 'success', icon: '💰', color: 'blue',
    title: isNew ? 'HPP Berhasil Disimpan' : 'HPP Berhasil Diperbarui',
    body: `HPP untuk produk "${name}" sudah tersimpan dengan margin ${margin === null ? '-' : `${margin}%`}.`,
  });
  const setting = ctx.db.prepare('SELECT notif_hpp FROM user_settings WHERE user_id = ?').get(ctx.user.id);
  if (setting && setting.notif_hpp === 1 && margin !== null && margin < 30) {
    notify(ctx.db, ctx.user.id, {
      type: 'warning', icon: '⚠️', color: 'red',
      title: 'Margin Produk Rendah',
      body: `Margin "${name}" hanya ${margin}%. Pertimbangkan menaikkan harga jual ke sekitar Rp ${calc.suggested_price.toLocaleString('id-ID')} atau menekan biaya.`,
    });
  }
}

function saveProduct(ctx, existingId) {
  const body = check(ctx.body, productSchema);
  assertCategory(ctx, body.category_id);
  assertNameFree(ctx, body.name, existingId ?? -1);
  const calc = calculate({ portions: body.portions, items: body.items, selling_price: body.selling_price });

  const id = transaction(ctx.db, () => {
    let pid = existingId;
    const cols = [body.name, body.emoji || '🍽️', body.category_id ?? null, body.portions, body.selling_price,
      calc.total_bahan, calc.total_biaya, calc.hpp_total, calc.hpp_per_portion, calc.profit_per_portion, calc.margin_percent];
    if (pid === null) {
      const r = ctx.db.prepare(`INSERT INTO products
        (name, emoji, category_id, portions, selling_price, total_bahan, total_biaya, hpp_total, hpp_per_portion,
         profit_per_portion, margin_percent, user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(...cols, ctx.user.id);
      pid = Number(r.lastInsertRowid);
    } else {
      ctx.db.prepare(`UPDATE products SET name=?, emoji=?, category_id=?, portions=?, selling_price=?, total_bahan=?,
        total_biaya=?, hpp_total=?, hpp_per_portion=?, profit_per_portion=?, margin_percent=?,
        updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND user_id = ?`).run(...cols, pid, ctx.user.id);
      ctx.db.prepare('DELETE FROM product_costs WHERE product_id = ?').run(pid);
    }
    const insItem = ctx.db.prepare('INSERT INTO product_costs (product_id, kind, name, emoji, amount, sort_order) VALUES (?,?,?,?,?,?)');
    body.items.forEach((it, i) => insItem.run(pid, it.kind, it.name, it.emoji || '', it.amount, i));
    ctx.db.prepare('INSERT INTO hpp_history (product_id, hpp_per_portion, selling_price, margin_percent) VALUES (?,?,?,?)')
      .run(pid, calc.hpp_per_portion, body.selling_price, calc.margin_percent);
    audit(ctx, existingId === null ? 'product.create' : 'product.update', 'product', pid,
      { name: body.name, hpp_per_portion: calc.hpp_per_portion, margin_percent: calc.margin_percent });
    notifySaved(ctx, body.name, calc, existingId === null);
    return pid;
  });
  return { id, calc };
}

function listProducts(ctx) {
  const { page, limit, offset } = pageParams(ctx.query, { defaultLimit: 50, maxLimit: 200 });
  const where = ['p.user_id = ?', 'p.deleted_at IS NULL'];
  const params = [ctx.user.id];
  if (ctx.query.category_id) {
    const cid = parseInt(ctx.query.category_id, 10);
    if (!Number.isInteger(cid)) throw E.badRequest('category_id tidak valid.');
    where.push('p.category_id = ?');
    params.push(cid);
  }
  if (ctx.query.q) {
    where.push(`p.name LIKE ? ESCAPE '\\'`);
    params.push(likePattern(ctx.query.q.slice(0, 80)));
  }
  const order = SORTS[ctx.query.sort] || SORTS.newest;
  const total = ctx.db.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = ctx.db
    .prepare(`${PRODUCT_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  return { data: rows.map(formatProduct), meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

function createProduct(ctx) {
  const { id } = saveProduct(ctx, null);
  return { status: 201, data: loadDetail(ctx, id) };
}

function updateProduct(ctx) {
  const id = Number(ctx.params.id);
  findOwned(ctx, id);
  saveProduct(ctx, id);
  return { data: loadDetail(ctx, id) };
}

function deleteProduct(ctx) {
  const id = Number(ctx.params.id);
  const p = findOwned(ctx, id);
  // Produk yang pernah terjual tidak dihapus permanen agar riwayat laporan tetap utuh.
  ctx.db.prepare(`UPDATE products SET deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`).run(id);
  audit(ctx, 'product.delete', 'product', id, { name: p.name });
  return { data: { deleted: true } };
}

function calcPreview(ctx) {
  const body = check(ctx.body, calcSchema);
  return { data: calculate({ ...body, selling_price: body.selling_price ?? 0 }) };
}

function listCategories(ctx) {
  const rows = ctx.db.prepare('SELECT id, name FROM categories WHERE is_active = 1 ORDER BY sort_order, name').all();
  return { data: rows };
}

function addSale(ctx) {
  const id = Number(ctx.params.id);
  const p = findOwned(ctx, id);
  const body = check(ctx.body, saleSchema);
  const soldAt = body.sold_at || new Date().toISOString();
  const t = Date.parse(soldAt);
  if (t > Date.now() + 5 * 60_000) throw E.validation({ sold_at: 'Waktu penjualan tidak boleh di masa depan.' });
  if (t < Date.now() - 366 * 86400_000) throw E.validation({ sold_at: 'Waktu penjualan maksimal 1 tahun ke belakang.' });

  const r = ctx.db
    .prepare('INSERT INTO sales (user_id, product_id, quantity, unit_price, unit_hpp, sold_at) VALUES (?,?,?,?,?,?)')
    .run(ctx.user.id, id, body.quantity, p.selling_price, p.hpp_per_portion, soldAt);
  const saleId = Number(r.lastInsertRowid);
  audit(ctx, 'sale.create', 'sale', saleId, { product_id: id, quantity: body.quantity });
  return {
    status: 201,
    data: {
      id: saleId, product_id: id, quantity: body.quantity, unit_price: p.selling_price,
      unit_hpp: p.hpp_per_portion, sold_at: soldAt,
      profit: (p.selling_price - p.hpp_per_portion) * body.quantity,
    },
  };
}

function listSales(ctx) {
  const { page, limit, offset } = pageParams(ctx.query, { defaultLimit: 20, maxLimit: 100 });
  const total = ctx.db.prepare('SELECT COUNT(*) AS n FROM sales WHERE user_id = ?').get(ctx.user.id).n;
  const rows = ctx.db
    .prepare(`SELECT s.id, s.product_id, p.name AS product_name, p.emoji, s.quantity, s.unit_price, s.unit_hpp, s.sold_at
              FROM sales s JOIN products p ON p.id = s.product_id
              WHERE s.user_id = ? ORDER BY s.sold_at DESC, s.id DESC LIMIT ? OFFSET ?`)
    .all(ctx.user.id, limit, offset);
  return { data: rows, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

function deleteSale(ctx) {
  const id = Number(ctx.params.id);
  const r = ctx.db.prepare('DELETE FROM sales WHERE id = ? AND user_id = ?').run(id, ctx.user.id);
  if (!r.changes) throw E.notFound('Catatan penjualan tidak ditemukan.');
  audit(ctx, 'sale.delete', 'sale', id);
  return { data: { deleted: true } };
}

function register(router) {
  router.get('/api/categories', ANY, listCategories);
  router.post('/api/hpp/calculate', USER, calcPreview);
  router.get('/api/products', USER, listProducts);
  router.post('/api/products', USER, createProduct);
  router.get('/api/products/:id', USER, (ctx) => ({ data: loadDetail(ctx, Number(ctx.params.id)) }));
  router.put('/api/products/:id', USER, updateProduct);
  router.delete('/api/products/:id', USER, deleteProduct);
  router.post('/api/products/:id/sales', USER, addSale);
  router.get('/api/sales', USER, listSales);
  router.delete('/api/sales/:id', USER, deleteSale);
}

module.exports = { register, formatProduct, PRODUCT_SELECT };
