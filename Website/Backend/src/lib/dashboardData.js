'use strict';
/** Data dashboard (pengguna atau admin): total & perbandingan periode sebelumnya, deret grafik, produk terlaris, aktivitas terbaru. */
const { QueryTypes, Op } = require('sequelize');
const sequelize = require('../config/database');
const { Product, User } = require('../models');

const RANGES = { '7d': { unit: 'day', n: 7 }, '30d': { unit: 'day', n: 30 }, '3m': { unit: 'week', n: 13 }, '1y': { unit: 'month', n: 12 } };
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fmt = (opts) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...opts });

/** Batas periode dalam zona waktu klien (tz = menit dari UTC, WIB = 420). */
function bounds(range, tz, now = Date.now()) {
  const cfg = RANGES[range] || RANGES['7d'];
  const l = new Date(now + tz * 60_000); // "waktu dinding" klien memakai komponen UTC
  const y = l.getUTCFullYear(); const m = l.getUTCMonth(); const d = l.getUTCDate(); const wd = (l.getUTCDay() + 6) % 7;
  const toUtc = (yy, mm, dd) => Date.UTC(yy, mm, dd) - tz * 60_000;
  const buckets = [];
  let from;
  if (cfg.unit === 'day') {
    from = toUtc(y, m, d - (cfg.n - 1));
    for (let i = 0; i < cfg.n; i += 1) {
      const b = new Date(Date.UTC(y, m, d - (cfg.n - 1) + i));
      buckets.push({ key: ymd(b), label: cfg.n === 7 ? fmt({ weekday: 'short' }).format(b) : String(b.getUTCDate()) });
    }
  } else if (cfg.unit === 'week') {
    from = toUtc(y, m, d - wd - 7 * (cfg.n - 1));
    for (let i = 0; i < cfg.n; i += 1) {
      const b = new Date(Date.UTC(y, m, d - wd - 7 * (cfg.n - 1 - i)));
      buckets.push({ key: ymd(b), label: fmt({ day: 'numeric', month: 'short' }).format(b) });
    }
  } else {
    from = toUtc(y, m - (cfg.n - 1), 1);
    for (let i = 0; i < cfg.n; i += 1) {
      const b = new Date(Date.UTC(y, m - (cfg.n - 1) + i, 1));
      buckets.push({ key: `${b.getUTCFullYear()}-${pad(b.getUTCMonth() + 1)}`, label: fmt({ month: 'short' }).format(b) });
    }
  }
  const to = now + 1;
  return { cfg, buckets, from: new Date(from), to: new Date(to), prevFrom: new Date(from - (to - from)) };
}

const local = ':tz MINUTE';
const groupExpr = (unit) => {
  const t = `DATE_ADD(s.sold_at, INTERVAL ${local})`;
  if (unit === 'month') return `DATE_FORMAT(${t}, '%Y-%m')`;
  if (unit === 'week') return `DATE_FORMAT(DATE_SUB(${t}, INTERVAL WEEKDAY(${t}) DAY), '%Y-%m-%d')`;
  return `DATE_FORMAT(${t}, '%Y-%m-%d')`;
};

async function buildOverview({ userId = null, range = '7d', tz = 0 }) {
  const b = bounds(range, tz);
  const own = userId ? 'AND s.user_id = :uid' : '';
  const rep = { tz, uid: userId, from: b.from, to: b.to, prevFrom: b.prevFrom };
  const q = (sql) => sequelize.query(sql, { replacements: rep, type: QueryTypes.SELECT });

  const [seriesRows, [cur], [prev], topRows] = await Promise.all([
    q(`SELECT ${groupExpr(b.cfg.unit)} AS k, COALESCE(SUM(s.quantity),0) AS units, COALESCE(SUM(s.quantity*s.unit_price),0) AS revenue, COALESCE(SUM(s.quantity*(s.unit_price-s.unit_hpp)),0) AS profit
         FROM sales s WHERE s.sold_at >= :from AND s.sold_at < :to ${own} GROUP BY k`),
    q(`SELECT COALESCE(SUM(s.quantity),0) AS units, COALESCE(SUM(s.quantity*s.unit_price),0) AS revenue, COALESCE(SUM(s.quantity*s.unit_hpp),0) AS cost
         FROM sales s WHERE s.sold_at >= :from AND s.sold_at < :to ${own}`),
    q(`SELECT COALESCE(SUM(s.quantity),0) AS units, COALESCE(SUM(s.quantity*s.unit_price),0) AS revenue, COALESCE(SUM(s.quantity*s.unit_hpp),0) AS cost
         FROM sales s WHERE s.sold_at >= :prevFrom AND s.sold_at < :from ${own}`),
    q(`SELECT p.id, p.name, p.emoji, (p.deleted_at IS NOT NULL) AS deleted, SUM(s.quantity) AS units, SUM(s.quantity*s.unit_price) AS revenue
         FROM sales s JOIN products p ON p.id = s.product_id WHERE s.sold_at >= :from AND s.sold_at < :to ${own}
        GROUP BY p.id, p.name, p.emoji, p.deleted_at ORDER BY units DESC, p.id LIMIT 5`),
  ]);

  const byKey = new Map(seriesRows.map((r) => [r.k, r]));
  const series = b.buckets.map((x) => {
    const r = byKey.get(x.key);
    return { key: x.key, label: x.label, units: Number(r?.units || 0), revenue: Number(r?.revenue || 0), profit: Number(r?.profit || 0) };
  });
  const tot = (r) => { const revenue = Number(r.revenue); const cost = Number(r.cost); return { units: Number(r.units), revenue, cost, profit: revenue - cost }; };
  const totals = tot(cur);
  totals.margin = totals.revenue ? Math.round((totals.profit / totals.revenue) * 1000) / 10 : 0;

  const scope = userId ? { user_id: userId, deleted_at: null } : { deleted_at: null };
  const [products, productsNew] = await Promise.all([
    Product.count({ where: scope }),
    Product.count({ where: { ...scope, created_at: { [Op.gte]: b.from } } }),
  ]);
  const counts = { products, products_new: productsNew };
  if (!userId) {
    counts.users = await User.count({ where: { role: 'user' } });
    counts.users_new = await User.count({ where: { role: 'user', created_at: { [Op.gte]: b.from } } });
  }
  return {
    range: RANGES[range] ? range : '7d', totals, prev: tot(prev), series, counts,
    top: topRows.map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, deleted: Boolean(Number(r.deleted)), units: Number(r.units), revenue: Number(r.revenue) })),
  };
}

/** Aktivitas terbaru milik satu pengguna: penjualan, perubahan produk, notifikasi. */
async function userActivity(userId) {
  const rep = { uid: userId };
  const q = (sql) => sequelize.query(sql, { replacements: rep, type: QueryTypes.SELECT });
  const [sales, audits, notes] = await Promise.all([
    q('SELECT s.sold_at AS at, s.quantity, s.unit_price, p.name FROM sales s JOIN products p ON p.id = s.product_id WHERE s.user_id = :uid ORDER BY s.sold_at DESC LIMIT 4'),
    q("SELECT action, entity_id, created_at AS at FROM audit_logs WHERE user_id = :uid AND action IN ('product.create','product.update','product.delete','product.stock_add','sale.delete') ORDER BY id DESC LIMIT 4"),
    q('SELECT title, created_at AS at FROM notifications WHERE user_id = :uid ORDER BY id DESC LIMIT 3'),
  ]);
  const ids = [...new Set(audits.map((a) => a.entity_id).filter(Boolean))];
  const names = ids.length ? new Map((await Product.findAll({ where: { id: ids }, attributes: ['id', 'name'] })).map((p) => [p.id, p.name])) : new Map();
  const items = [
    ...sales.map((s) => ({ kind: 'sale', at: s.at, name: s.name, quantity: Number(s.quantity), amount: Number(s.quantity) * Number(s.unit_price) })),
    ...audits.map((a) => ({ kind: 'audit', at: a.at, action: a.action, name: names.get(a.entity_id) || '' })),
    ...notes.map((n) => ({ kind: 'notif', at: n.at, title: n.title })),
  ];
  return items.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6);
}

/** Aktivitas terbaru seluruh sistem (admin) dari audit log. */
async function adminActivity() {
  const rows = await sequelize.query('SELECT action, actor_email, entity, entity_id, created_at AS at FROM audit_logs ORDER BY id DESC LIMIT 6', { type: QueryTypes.SELECT });
  return rows.map((r) => ({ kind: 'audit', at: r.at, action: r.action, actor: r.actor_email || '', entity: r.entity || '', entity_id: r.entity_id }));
}

module.exports = { buildOverview, userActivity, adminActivity, bounds };
