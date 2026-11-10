'use strict';
const { E } = require('../lib/errors');
const { PdfDoc } = require('../lib/pdf');
const { audit } = require('../lib/services');
const T = require('../lib/time');
const { USER } = require('../auth');
const { loadStore } = require('./auth');

const pct = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 1000) / 10 : null);
const rp = (n) => `${n < 0 ? '-' : ''}Rp ${String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

function monthlySeries(ctx, userId, n) {
  const tz = ctx.config.tzOffsetHours;
  const months = T.lastMonths(tz, n);
  const rows = ctx.db
    .prepare(`SELECT strftime('%Y-%m', datetime(sold_at, ?)) AS ym,
                     SUM(quantity) AS units, SUM(quantity * unit_hpp) AS hpp, SUM(quantity * unit_price) AS revenue
              FROM sales WHERE user_id = ? AND sold_at >= ? GROUP BY ym`)
    .all(T.sqlOffset(tz), userId, T.monthStartIso(months[0].key, tz));
  const byKey = new Map(rows.map((r) => [r.ym, r]));
  return months.map((m) => {
    const r = byKey.get(m.key);
    const hpp = r ? r.hpp : 0;
    const revenue = r ? r.revenue : 0;
    return { month: m.key, label: m.label, label_long: m.label_long, units: r ? r.units : 0, total_hpp: hpp, revenue, gross_profit: revenue - hpp };
  });
}

function realizedMargin(m) {
  return m.revenue > 0 ? (m.gross_profit / m.revenue) * 100 : null;
}

function topProducts(ctx, userId, limit) {
  const tz = ctx.config.tzOffsetHours;
  const key = T.currentMonthKey(tz);
  return ctx.db
    .prepare(`SELECT p.id, p.name, p.emoji, p.margin_percent, SUM(s.quantity) AS units
              FROM sales s JOIN products p ON p.id = s.product_id
              WHERE s.user_id = ? AND s.sold_at >= ? AND s.sold_at < ? AND p.deleted_at IS NULL
              GROUP BY p.id ORDER BY units DESC, p.name LIMIT ?`)
    .all(userId, T.monthStartIso(key, tz), T.monthStartIso(T.nextMonthKey(key), tz), limit);
}

function leaderboard(ctx, userId, limit) {
  return ctx.db
    .prepare(`SELECT id, name, emoji, margin_percent FROM products
              WHERE user_id = ? AND deleted_at IS NULL AND margin_percent IS NOT NULL
              ORDER BY margin_percent DESC, id LIMIT ?`)
    .all(userId, limit);
}

function dashboard(ctx) {
  const tz = ctx.config.tzOffsetHours;
  const uid = ctx.user.id;
  const series = monthlySeries(ctx, uid, 6);
  const cur = series[series.length - 1];
  const prev = series[series.length - 2];
  const monthStart = T.monthStartIso(T.currentMonthKey(tz), tz);

  const products = ctx.db.prepare(`SELECT COUNT(*) AS n, AVG(margin_percent) AS avg_margin,
      SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new_n
      FROM products WHERE user_id = ? AND deleted_at IS NULL`).get(monthStart, uid);
  const today = ctx.db.prepare('SELECT COALESCE(SUM(quantity),0) AS n FROM sales WHERE user_id = ? AND sold_at >= ?')
    .get(uid, T.todayStartIso(tz)).n;
  const unread = ctx.db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0').get(uid).n;

  const mNow = realizedMargin(cur);
  const mPrev = realizedMargin(prev);

  return {
    data: {
      stats: {
        total_hpp_month: cur.total_hpp,
        hpp_trend_percent: pct(cur.total_hpp, prev.total_hpp),
        total_products: products.n,
        new_products_month: products.new_n || 0,
        units_month: cur.units,
        units_today: today,
        avg_margin: products.avg_margin === null ? null : Math.round(products.avg_margin * 10) / 10,
        margin_trend_points: mNow !== null && mPrev !== null ? Math.round((mNow - mPrev) * 10) / 10 : null,
      },
      chart: series.map((s) => ({ month: s.month, label: s.label, total_hpp: s.total_hpp })),
      top_products: topProducts(ctx, uid, 3),
      unread_notifications: unread,
    },
  };
}

function summaryData(ctx, n) {
  const uid = ctx.user.id;
  const series = monthlySeries(ctx, uid, n);
  const cur = series[series.length - 1];
  const prev = series[series.length - 2] || { total_hpp: 0 };
  const top = topProducts(ctx, uid, 1)[0] || null;
  const avg = ctx.db.prepare('SELECT AVG(margin_percent) AS a FROM products WHERE user_id = ? AND deleted_at IS NULL').get(uid).a;
  const mNow = realizedMargin(cur);
  const mPrev = series.length > 1 ? realizedMargin(series[series.length - 2]) : null;
  return {
    totals: {
      total_hpp_month: cur.total_hpp,
      hpp_trend_percent: pct(cur.total_hpp, prev.total_hpp),
      revenue_month: cur.revenue,
      gross_profit_month: cur.gross_profit,
      avg_margin: avg === null ? null : Math.round(avg * 10) / 10,
      margin_trend_points: mNow !== null && mPrev !== null ? Math.round((mNow - mPrev) * 10) / 10 : null,
      top_product: top,
    },
    monthly: series,
    leaderboard: leaderboard(ctx, uid, 10),
  };
}

function parseMonths(ctx) {
  const n = parseInt(ctx.query.months, 10) || 6;
  if (n < 2 || n > 12) throw E.badRequest('months harus antara 2 dan 12.');
  return n;
}

function summary(ctx) {
  return { data: summaryData(ctx, parseMonths(ctx)) };
}

/* ---------- Export ---------- */
const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // cegah formula injection di Excel
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvRow = (cells) => cells.map(csvCell).join(',');

function productRows(ctx) {
  return ctx.db
    .prepare(`SELECT p.name, c.name AS category, p.portions, p.hpp_total, p.hpp_per_portion, p.selling_price,
                     p.profit_per_portion, p.margin_percent,
                     (SELECT COALESCE(SUM(s.quantity),0) FROM sales s WHERE s.product_id = p.id) AS units_sold
              FROM products p LEFT JOIN categories c ON c.id = p.category_id
              WHERE p.user_id = ? AND p.deleted_at IS NULL ORDER BY p.name COLLATE NOCASE`)
    .all(ctx.user.id);
}

function exportCsv(ctx, data, products, store) {
  const lines = [
    csvRow(['Laporan HPP', store ? store.name : '']),
    csvRow(['Dibuat', new Date().toISOString()]),
    '',
    csvRow(['Produk', 'Kategori', 'Porsi', 'Total HPP', 'HPP per Porsi', 'Harga Jual', 'Untung per Porsi', 'Margin (%)', 'Total Terjual']),
    ...products.map((p) => csvRow([p.name, p.category || '', p.portions, p.hpp_total, p.hpp_per_portion, p.selling_price, p.profit_per_portion, p.margin_percent, p.units_sold])),
    '',
    csvRow(['Bulan', 'Porsi Terjual', 'Total HPP', 'Pendapatan', 'Laba Kotor']),
    ...data.monthly.map((m) => csvRow([m.label_long, m.units, m.total_hpp, m.revenue, m.gross_profit])),
  ];
  return Buffer.from(`\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
}

function exportPdf(ctx, data, products, store) {
  const doc = new PdfDoc();
  const L = doc.MARGIN;
  const R = doc.PAGE_W - doc.MARGIN;
  const orange = [1, 0.42, 0.21];
  const muted = [0.53, 0.53, 0.53];

  doc.text(L, 'Laporan HPP', { size: 20, bold: true, color: orange });
  doc.gap(18);
  doc.text(L, `${store ? store.name : ''}  |  Dibuat ${T.formatDateId(new Date().toISOString(), ctx.config.tzOffsetHours)}`, { size: 9, color: muted });
  doc.gap(28);

  const t = data.totals;
  doc.text(L, 'Ringkasan Bulan Ini', { size: 12, bold: true });
  doc.gap(18);
  const summaryLines = [
    ['Total HPP terjual', rp(t.total_hpp_month)],
    ['Pendapatan', rp(t.revenue_month)],
    ['Laba kotor', rp(t.gross_profit_month)],
    ['Rata-rata margin produk', t.avg_margin === null ? '-' : `${t.avg_margin}%`],
    ['Produk terlaris', t.top_product ? `${t.top_product.name} (${t.top_product.units} porsi)` : '-'],
  ];
  for (const [k, v] of summaryLines) {
    doc.text(L, k, { size: 10, color: muted });
    doc.text(R, v, { size: 10, bold: true, align: 'right' });
    doc.gap(15);
  }
  doc.gap(14);

  doc.text(L, 'Daftar Produk', { size: 12, bold: true });
  doc.gap(18);
  const cols = { name: L, hpp: 300, price: 370, profit: 445, margin: R };
  const head = () => {
    doc.text(cols.name, 'Produk', { size: 9, bold: true, color: muted });
    doc.text(cols.hpp, 'HPP', { size: 9, bold: true, color: muted, align: 'right' });
    doc.text(cols.price, 'Harga Jual', { size: 9, bold: true, color: muted, align: 'right' });
    doc.text(cols.profit, 'Untung', { size: 9, bold: true, color: muted, align: 'right' });
    doc.text(cols.margin, 'Margin', { size: 9, bold: true, color: muted, align: 'right' });
    doc.rule();
    doc.gap(16);
  };
  head();
  if (!products.length) { doc.text(L, 'Belum ada produk.', { size: 10, color: muted }); doc.gap(16); }
  for (const p of products) {
    if (doc.y < 80) { doc.newPage(); head(); }
    doc.text(cols.name, p.name.length > 38 ? `${p.name.slice(0, 36)}..` : p.name, { size: 10 });
    doc.text(cols.hpp, rp(p.hpp_per_portion), { size: 10, align: 'right' });
    doc.text(cols.price, rp(p.selling_price), { size: 10, align: 'right' });
    doc.text(cols.profit, rp(p.profit_per_portion), { size: 10, align: 'right' });
    doc.text(cols.margin, p.margin_percent === null ? '-' : `${p.margin_percent}%`, { size: 10, bold: true, align: 'right' });
    doc.gap(16);
  }
  doc.gap(14);

  if (doc.y < 200) doc.newPage();
  doc.text(L, 'Rekap Bulanan', { size: 12, bold: true });
  doc.gap(18);
  const mc = { m: L, units: 250, hpp: 360, rev: 450, profit: R };
  doc.text(mc.m, 'Bulan', { size: 9, bold: true, color: muted });
  doc.text(mc.units, 'Porsi', { size: 9, bold: true, color: muted, align: 'right' });
  doc.text(mc.hpp, 'Total HPP', { size: 9, bold: true, color: muted, align: 'right' });
  doc.text(mc.rev, 'Pendapatan', { size: 9, bold: true, color: muted, align: 'right' });
  doc.text(mc.profit, 'Laba Kotor', { size: 9, bold: true, color: muted, align: 'right' });
  doc.rule();
  doc.gap(16);
  for (const m of [...data.monthly].reverse()) {
    doc.text(mc.m, m.label_long, { size: 10 });
    doc.text(mc.units, String(m.units), { size: 10, align: 'right' });
    doc.text(mc.hpp, rp(m.total_hpp), { size: 10, align: 'right' });
    doc.text(mc.rev, rp(m.revenue), { size: 10, align: 'right' });
    doc.text(mc.profit, rp(m.gross_profit), { size: 10, bold: true, align: 'right' });
    doc.gap(16);
  }
  return doc.build();
}

function exportReport(ctx) {
  const format = (ctx.query.format || 'pdf').toLowerCase();
  if (!['pdf', 'csv'].includes(format)) throw E.badRequest('format harus pdf atau csv.');
  const data = summaryData(ctx, parseMonths(ctx));
  const products = productRows(ctx);
  const store = loadStore(ctx.db, ctx.user.id);
  const stamp = new Date().toISOString().slice(0, 10);
  audit(ctx, 'report.export', 'report', null, { format });
  if (format === 'csv') {
    return { status: 200, raw: exportCsv(ctx, data, products, store),
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="laporan-hpp-${stamp}.csv"` } };
  }
  return { status: 200, raw: exportPdf(ctx, data, products, store),
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="laporan-hpp-${stamp}.pdf"` } };
}

function register(router) {
  router.get('/api/dashboard', USER, dashboard);
  router.get('/api/reports/summary', USER, summary);
  router.get('/api/reports/export', USER, exportReport);
}

module.exports = { register };
