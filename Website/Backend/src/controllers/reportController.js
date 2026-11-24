'use strict';
const { Op } = require('sequelize');
const { Product, Sale } = require('../models');
const { PdfDoc } = require('../lib/pdf');

const csvCell = (v) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // cegah formula injection di Excel
  return `"${s.replace(/"/g, '""')}"`;
};

async function summary(req, res) {
  const months = Math.min(24, Math.max(1, Number(req.query.months) || 6));
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  const rows = await Sale.findAll({
    where: { user_id: req.user.id, sold_at: { [Op.gte]: since } },
    attributes: ['quantity', 'unit_price', 'unit_hpp', 'sold_at'], order: [['sold_at', 'ASC']],
  });
  const total = rows.reduce((a, r) => {
    a.units += Number(r.quantity);
    a.revenue += Number(r.quantity) * Number(r.unit_price);
    a.hpp += Number(r.quantity) * Number(r.unit_hpp);
    return a;
  }, { units: 0, revenue: 0, hpp: 0 });
  total.profit = total.revenue - total.hpp;
  res.json({ data: { months, summary: total, sales: rows } });
}

function buildPdf(calc, rowCount) {
  const rp = (n) => `Rp${new Intl.NumberFormat('id-ID').format(n)}`;
  const total = calc.reduce((a, c) => ({ revenue: a.revenue + c.revenue, profit: a.profit + c.profit }), { revenue: 0, profit: 0 });
  const pdf = new PdfDoc();
  pdf.text(45, 'Laporan Penjualan WarungKu HPP', { size: 16, bold: true }); pdf.gap(24);
  pdf.text(45, `Jumlah transaksi: ${rowCount}`); pdf.gap(14);
  pdf.text(45, `Omzet: ${rp(total.revenue)}   Laba: ${rp(total.profit)}`); pdf.gap(22);
  for (const c of calc.slice(0, 2000)) {
    pdf.ensure(16);
    pdf.text(45, `${new Date(c.r.sold_at).toLocaleDateString('id-ID')} | ${c.r.product?.name || '-'} | ${c.qty} x ${rp(c.price)}`, { size: 8 });
    pdf.gap(14);
  }
  return pdf.build();
}

function buildCsv(calc) {
  const header = ['Tanggal', 'Produk', 'Jumlah', 'Harga Satuan', 'HPP Satuan', 'Omzet', 'Total HPP', 'Laba'];
  const lines = [header.map(csvCell).join(',')];
  for (const c of calc) lines.push([c.r.sold_at, c.r.product?.name, c.qty, c.price, c.hpp, c.revenue, c.cost, c.profit].map(csvCell).join(','));
  return `\uFEFF${lines.join('\r\n')}`;
}

async function exportReport(req, res) {
  const rows = await Sale.findAll({
    where: { user_id: req.user.id }, include: [{ model: Product, as: 'product', attributes: ['name'] }], order: [['sold_at', 'DESC'], ['id', 'DESC']],
  });
  const calc = rows.map((r) => {
    const qty = Number(r.quantity), price = Number(r.unit_price), hpp = Number(r.unit_hpp);
    return { r, qty, price, hpp, revenue: qty * price, cost: qty * hpp, profit: qty * (price - hpp) };
  });

  if (req.query.format === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-warungku.pdf"');
    return res.send(buildPdf(calc, rows.length));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="laporan-warungku.csv"');
  res.send(buildCsv(calc));
}

module.exports = { summary, exportReport };
