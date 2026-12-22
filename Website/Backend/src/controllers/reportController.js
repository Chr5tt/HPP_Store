'use strict';
const { Op } = require('sequelize');
const { Product, Sale, Store, User } = require('../models');
const { PdfDoc } = require('../lib/pdf');
const { buildXlsx } = require('../lib/xlsx');

const csvCell = (v) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // cegah formula injection di Excel
  return `"${s.replace(/"/g, '""')}"`;
};

/**
 * Rentang laporan. Frontend mengirim from/to (ISO, dihitung di zona waktu pengguna) untuk filter harian,
 * mingguan dan bulanan; tanpa itu dipakai "months" bulan terakhir. to bersifat eksklusif.
 */
function parseRange(query) {
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;
  if (from && to && !Number.isNaN(+from) && !Number.isNaN(+to) && from < to && to - from <= 800 * 86_400_000) return { from, to };
  const months = Math.min(24, Math.max(1, Number(query.months) || 6));
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  return { from: since, to: new Date(Date.now() + 60_000), months };
}
const rangeWhere = (r) => ({ [Op.gte]: r.from, [Op.lt]: r.to });

/** Cakupan data: pengguna biasa hanya miliknya; admin boleh semua pengguna atau satu pengguna lewat ?user_id=. */
function scopeWhere(req) {
  if (req.user.role !== 'admin') return { user_id: req.user.id };
  const id = Number(req.query.user_id);
  return Number.isInteger(id) && id > 0 ? { user_id: id } : {};
}

async function summary(req, res) {
  const range = parseRange(req.query);
  const rows = await Sale.findAll({
    where: { ...scopeWhere(req), sold_at: rangeWhere(range) },
    attributes: ['quantity', 'unit_price', 'unit_hpp', 'sold_at'], order: [['sold_at', 'ASC']],
  });
  const total = rows.reduce((a, r) => {
    a.units += Number(r.quantity);
    a.revenue += Number(r.quantity) * Number(r.unit_price);
    a.hpp += Number(r.quantity) * Number(r.unit_hpp);
    return a;
  }, { units: 0, revenue: 0, hpp: 0 });
  total.profit = total.revenue - total.hpp;
  res.json({ data: { ...range, summary: total, sales: rows } });
}

const NAVY = [0.09, 0.17, 0.15]; // warna gelap tema (--dark)
const LIME = [0.85, 0.95, 0.48];
const MUTED = [0.45, 0.5, 0.55];
const rp = (n) => `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(n))}`;
const fnum = (n) => new Intl.NumberFormat('id-ID').format(n);

/** Zona waktu dari browser pengguna agar tanggal & jam sesuai lokal (default WIB). */
function safeTz(tz) {
  try { new Intl.DateTimeFormat('id-ID', { timeZone: tz }); return tz; } catch { return 'Asia/Jakarta'; }
}
function dateParts(d, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  // serial: tanggal Excel (hari sejak 30-12-1899), time: pecahan hari untuk jam:menit.
  const serial = Math.round(Date.UTC(+p.year, +p.month - 1, +p.day) / 86_400_000) + 25569;
  return { iso: `${p.year}-${p.month}-${p.day}`, dmy: `${p.day}/${p.month}/${p.year}`, time: `${p.hour}:${p.minute}`, serial, fraction: (+p.hour * 60 + +p.minute) / 1440 };
}

function totals(calc) {
  const t = calc.reduce((a, c) => ({ units: a.units + c.qty, revenue: a.revenue + c.revenue, cost: a.cost + c.cost, profit: a.profit + c.profit }), { units: 0, revenue: 0, cost: 0, profit: 0 });
  t.count = calc.length;
  t.margin = t.revenue ? Math.round((t.profit / t.revenue) * 1000) / 10 : 0;
  return t;
}

const COLS = [
  { key: 'no', title: 'No', w: 28, align: 'center' },
  { key: 'date', title: 'Tanggal', w: 66 },
  { key: 'time', title: 'Jam', w: 42 },
  { key: 'product', title: 'Produk', w: 172 },
  { key: 'qty', title: 'Jumlah', w: 50, align: 'right' },
  { key: 'price', title: 'Harga Satuan', w: 76, align: 'right' },
  { key: 'hpp', title: 'HPP Satuan', w: 72, align: 'right' },
  { key: 'revenue', title: 'Omzet', w: 84, align: 'right' },
  { key: 'cost', title: 'Total HPP', w: 80, align: 'right' },
  { key: 'profit', title: 'Laba', w: 92, align: 'right' },
];

function buildPdf(calc, meta) {
  const pdf = new PdfDoc({ landscape: true });
  const L = pdf.MARGIN; const R = pdf.PAGE_W - pdf.MARGIN; const W = R - L;
  const t = totals(calc);
  const ROW = 18;

  const cell = (col, x, value, opts) => {
    const pad = 6;
    const txt = pdf.fit(value, col.w - pad * 2, opts.size, opts.bold);
    if (col.align === 'right') pdf.text(x + col.w - pad, txt, { ...opts, align: 'right' });
    else if (col.align === 'center') pdf.text(x + col.w / 2, txt, { ...opts, align: 'center' });
    else pdf.text(x + pad, txt, opts);
  };
  const tableHeader = () => {
    pdf.rect(L, pdf.y, W, ROW + 2, NAVY);
    let x = L;
    const y0 = pdf.y; pdf.y -= 13;
    for (const c of COLS) { cell(c, x, c.title, { size: 8, bold: true, color: LIME }); x += c.w; }
    pdf.y = y0 - ROW - 2;
  };
  const row = (vals, { fill, bold = false } = {}) => {
    if (fill) pdf.rect(L, pdf.y, W, ROW, fill);
    const y0 = pdf.y; pdf.y -= 12.5;
    let x = L;
    for (const c of COLS) { cell(c, x, vals[c.key], { size: 8, bold }); x += c.w; }
    pdf.y = y0 - ROW;
    pdf.line(L, pdf.y, R, pdf.y);
  };

  // Kop laporan
  pdf.rect(0, pdf.PAGE_H, pdf.PAGE_W, 92, NAVY);
  pdf.y = pdf.PAGE_H - 40;
  pdf.text(L, meta.storeName, { size: 20, bold: true, color: [1, 1, 1] });
  pdf.text(R, 'LAPORAN PENJUALAN', { size: 13, bold: true, color: LIME, align: 'right' });
  pdf.gap(18);
  pdf.text(L, meta.address || `Pemilik: ${meta.owner}`, { size: 9, color: [0.8, 0.86, 0.83] });
  pdf.text(R, `Periode: ${meta.period}`, { size: 9, color: [0.8, 0.86, 0.83], align: 'right' });
  pdf.gap(13);
  if (meta.address) pdf.text(L, `Pemilik: ${meta.owner}`, { size: 9, color: [0.8, 0.86, 0.83] });
  pdf.text(R, `Dicetak: ${meta.printed}`, { size: 9, color: [0.8, 0.86, 0.83], align: 'right' });
  pdf.y = pdf.PAGE_H - 92 - 22;

  // Kartu ringkasan
  const cards = [['Transaksi', fnum(t.count)], ['Unit terjual', fnum(t.units)], ['Omzet', rp(t.revenue)], ['Total HPP', rp(t.cost)], ['Laba', rp(t.profit)], ['Margin laba', `${String(t.margin).replace('.', ',')}%`]];
  const gapX = 8; const cw = (W - gapX * (cards.length - 1)) / cards.length;
  cards.forEach(([label, value], i) => {
    const x = L + i * (cw + gapX); const y0 = pdf.y;
    pdf.rect(x, y0, cw, 46, [0.97, 0.98, 0.97], [0.88, 0.91, 0.89]);
    pdf.y = y0 - 16; pdf.text(x + 10, label.toUpperCase(), { size: 7, bold: true, color: MUTED });
    pdf.y = y0 - 34; pdf.text(x + 10, pdf.fit(value, cw - 20, 12, true), { size: 12, bold: true, color: i === 4 ? [0.18, 0.45, 0.3] : [0.1, 0.12, 0.15] });
    pdf.y = y0;
  });
  pdf.gap(46 + 22);
  pdf.text(L, 'Rincian Transaksi', { size: 11, bold: true }); pdf.gap(10);

  // Tabel transaksi; header diulang di setiap halaman baru
  tableHeader();
  pdf.onNewPage = () => { pdf.y = pdf.PAGE_H - 45; tableHeader(); };
  if (!calc.length) row({ no: '', date: '', time: '', product: 'Tidak ada transaksi pada periode ini.', qty: '', price: '', hpp: '', revenue: '', cost: '', profit: '' });
  calc.forEach((c, i) => {
    pdf.ensure(ROW + 4);
    row({ no: i + 1, date: c.when.dmy, time: c.when.time, product: c.name, qty: fnum(c.qty), price: rp(c.price), hpp: rp(c.hpp), revenue: rp(c.revenue), cost: rp(c.cost), profit: rp(c.profit) },
      { fill: i % 2 ? [0.975, 0.98, 0.985] : null });
  });
  pdf.ensure(ROW + 4);
  row({ no: '', date: 'TOTAL', time: '', product: `${fnum(t.count)} transaksi`, qty: fnum(t.units), price: '', hpp: '', revenue: rp(t.revenue), cost: rp(t.cost), profit: rp(t.profit) }, { fill: [0.93, 0.97, 0.88], bold: true });
  pdf.onNewPage = null;

  pdf.footer = (n, total) => ({ left: `${meta.storeName} - Laporan Penjualan ${meta.period}  |  Dibuat dengan WarungKu HPP`, right: `Halaman ${n} dari ${total}` });
  return pdf.build();
}

/** CSV memakai pemisah ";" agar langsung terbaca per kolom di Excel berbahasa Indonesia. */
function buildCsv(calc, meta) {
  const t = totals(calc);
  const line = (cells) => cells.map((v) => (typeof v === 'number' ? String(v) : csvCell(v))).join(';');
  const out = [
    line(['LAPORAN PENJUALAN']),
    line(['Nama warung', meta.storeName]),
    ...(meta.address ? [line(['Alamat', meta.address])] : []),
    line(['Pemilik', meta.owner]),
    line(['Periode', meta.period]),
    line(['Dicetak', meta.printed]),
    '',
    line(['RINGKASAN']),
    line(['Jumlah transaksi', t.count]),
    line(['Total unit terjual', t.units]),
    line(['Omzet (Rp)', t.revenue]),
    line(['Total HPP (Rp)', t.cost]),
    line(['Laba (Rp)', t.profit]),
    line(['Margin laba (%)', String(t.margin).replace('.', ',')]),
    '',
    line(['RINCIAN TRANSAKSI']),
    line(['No', 'Tanggal', 'Jam', 'Produk', 'Jumlah', 'Harga Satuan (Rp)', 'HPP Satuan (Rp)', 'Omzet (Rp)', 'Total HPP (Rp)', 'Laba (Rp)']),
    ...calc.map((c, i) => line([i + 1, c.when.iso, c.when.time, c.name, c.qty, c.price, c.hpp, c.revenue, c.cost, c.profit])),
    line(['', 'TOTAL', '', `${t.count} transaksi`, t.units, '', '', t.revenue, t.cost, t.profit]),
  ];
  return `\uFEFF${out.join('\r\n')}`;
}

/** Gaya sel Excel, warna mengikuti kop PDF. Urutan xfs = nomor style (X.*). */
const XLSX_STYLES = {
  numFmts: ['<numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0"/>', '<numFmt numFmtId="165" formatCode="#,##0"/>', '<numFmt numFmtId="166" formatCode="dd/mm/yyyy"/>', '<numFmt numFmtId="167" formatCode="hh:mm"/>', '<numFmt numFmtId="168" formatCode="0.0&quot;%&quot;"/>'],
  fonts: [
    '<font><sz val="10"/><color rgb="FF1A1F26"/><name val="Calibri"/></font>',
    '<font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
    '<font><sz val="10"/><color rgb="FFCFDDD6"/><name val="Calibri"/></font>',
    '<font><b/><sz val="14"/><color rgb="FFD9F27A"/><name val="Calibri"/></font>',
    '<font><b/><sz val="12"/><color rgb="FF172B25"/><name val="Calibri"/></font>',
    '<font><b/><sz val="8"/><color rgb="FF73808C"/><name val="Calibri"/></font>',
    '<font><b/><sz val="13"/><color rgb="FF1A1F26"/><name val="Calibri"/></font>',
    '<font><b/><sz val="13"/><color rgb="FF2E7350"/><name val="Calibri"/></font>',
    '<font><b/><sz val="10"/><color rgb="FFD9F27A"/><name val="Calibri"/></font>',
    '<font><b/><sz val="10"/><color rgb="FF1A1F26"/><name val="Calibri"/></font>',
  ],
  fills: ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FF172B25"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF6F8F6"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFEEF7E1"/></patternFill></fill>'],
  borders: ['<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left style="thin"><color rgb="FFDFE5E1"/></left><right style="thin"><color rgb="FFDFE5E1"/></right><top style="thin"><color rgb="FFDFE5E1"/></top><bottom style="thin"><color rgb="FFDFE5E1"/></bottom><diagonal/></border>'],
  xfs: [],
};
const X = {};
[
  ['base', 0, 0, 0, 0, ''],
  ['title', 0, 1, 2, 0, '<alignment vertical="center" indent="1"/>'],
  ['band', 0, 2, 2, 0, '<alignment vertical="center" indent="1"/>'],
  ['bandTitle', 0, 3, 2, 0, '<alignment horizontal="right" vertical="center" indent="1"/>'],
  ['bandRight', 0, 2, 2, 0, '<alignment horizontal="right" vertical="center" indent="1"/>'],
  ['section', 0, 4, 0, 0, '<alignment vertical="center"/>'],
  ['cardLabel', 0, 5, 3, 1, '<alignment vertical="bottom" indent="1"/>'],
  ['cardInt', 165, 6, 3, 1, '<alignment horizontal="left" vertical="center" indent="1"/>'],
  ['cardRp', 164, 6, 3, 1, '<alignment horizontal="left" vertical="center" indent="1"/>'],
  ['cardProfit', 164, 7, 3, 1, '<alignment horizontal="left" vertical="center" indent="1"/>'],
  ['cardPct', 168, 6, 3, 1, '<alignment horizontal="left" vertical="center" indent="1"/>'],
  ['th', 0, 8, 2, 1, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],
  ['td', 0, 0, 0, 1, '<alignment vertical="center"/>'],
  ['tdNo', 0, 0, 0, 1, '<alignment horizontal="center" vertical="center"/>'],
  ['tdDate', 166, 0, 0, 1, '<alignment horizontal="center" vertical="center"/>'],
  ['tdTime', 167, 0, 0, 1, '<alignment horizontal="center" vertical="center"/>'],
  ['tdInt', 165, 0, 0, 1, '<alignment horizontal="right" vertical="center"/>'],
  ['tdRp', 164, 0, 0, 1, '<alignment horizontal="right" vertical="center"/>'],
  ['totLabel', 0, 9, 4, 1, '<alignment vertical="center"/>'],
  ['totInt', 165, 9, 4, 1, '<alignment horizontal="right" vertical="center"/>'],
  ['totRp', 164, 9, 4, 1, '<alignment horizontal="right" vertical="center"/>'],
].forEach(([name, numFmt, font, fill, border, align], i) => {
  X[name] = i;
  XLSX_STYLES.xfs.push(`<xf numFmtId="${numFmt}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${align}</xf>`);
});

function buildExcel(calc, meta) {
  const t = totals(calc);
  const rows = {}; const merges = [];
  const put = (r, c, v, style, extra = {}) => { rows[r] = rows[r] || { cells: {} }; rows[r].cells[c] = { v, s: style, ...extra }; };
  const height = (r, h) => { rows[r] = rows[r] || { cells: {} }; rows[r].height = h; };
  const band = (r, left, right, leftStyle, rightStyle) => {
    for (let c = 0; c < 10; c += 1) put(r, c, '', X.band);
    put(r, 0, left, leftStyle); put(r, 6, right, rightStyle);
    merges.push(`A${r + 1}:F${r + 1}`, `G${r + 1}:J${r + 1}`);
  };

  // Kop laporan (sama seperti PDF)
  band(0, meta.storeName, 'LAPORAN PENJUALAN', X.title, X.bandTitle); height(0, 36);
  band(1, meta.address || `Pemilik: ${meta.owner}`, `Periode: ${meta.period}`, X.band, X.bandRight); height(1, 18);
  band(2, meta.address ? `Pemilik: ${meta.owner}` : '', `Dicetak: ${meta.printed}`, X.band, X.bandRight); height(2, 18);
  band(3, '', '', X.band, X.band); height(3, 8);

  // Kartu ringkasan
  put(5, 0, 'RINGKASAN', X.section); height(5, 22);
  const cards = [[0, 1, 'TRANSAKSI', t.count, X.cardInt], [2, 3, 'UNIT TERJUAL', t.units, X.cardInt], [4, 5, 'OMZET', t.revenue, X.cardRp],
    [6, 6, 'TOTAL HPP', t.cost, X.cardRp], [7, 7, 'LABA', t.profit, X.cardProfit], [8, 9, 'MARGIN LABA', t.margin, X.cardPct]];
  for (const [c1, c2, label, value, style] of cards) {
    for (let c = c1; c <= c2; c += 1) { put(6, c, '', X.cardLabel); put(7, c, '', style); }
    put(6, c1, label, X.cardLabel); put(7, c1, value, style);
    if (c2 > c1) { const a = String.fromCharCode(65 + c1); const b = String.fromCharCode(65 + c2); merges.push(`${a}7:${b}7`, `${a}8:${b}8`); }
  }
  height(6, 20); height(7, 28);

  // Tabel transaksi (Excel Table: filter, urut, baris belang otomatis)
  put(9, 0, 'RINCIAN TRANSAKSI', X.section); height(9, 22);
  const HEAD = ['No', 'Tanggal', 'Jam', 'Produk', 'Jumlah', 'Harga Satuan', 'HPP Satuan', 'Omzet', 'Total HPP', 'Laba'];
  const H = 10;
  HEAD.forEach((h, c) => put(H, c, h, X.th)); height(H, 24);
  const list = calc.length ? calc : [null];
  list.forEach((c, i) => {
    const r = H + 1 + i;
    if (!c) { put(r, 0, '', X.tdNo); put(r, 1, '', X.tdDate); put(r, 2, '', X.tdTime); put(r, 3, 'Tidak ada transaksi pada periode ini.', X.td); for (let k = 4; k < 10; k += 1) put(r, k, '', X.tdRp); return; }
    put(r, 0, i + 1, X.tdNo); put(r, 1, c.when.serial, X.tdDate); put(r, 2, c.when.fraction, X.tdTime); put(r, 3, c.name, X.td);
    put(r, 4, c.qty, X.tdInt); put(r, 5, c.price, X.tdRp); put(r, 6, c.hpp, X.tdRp); put(r, 7, c.revenue, X.tdRp); put(r, 8, c.cost, X.tdRp); put(r, 9, c.profit, X.tdRp);
    height(r, 18);
  });
  const T = H + 1 + list.length;
  const sum = (col, v) => ({ f: `SUBTOTAL(109,Transaksi[${col}])`, v });
  put(T, 0, '', X.totLabel); put(T, 1, 'TOTAL', X.totLabel); put(T, 2, '', X.totLabel); put(T, 3, `${t.count} transaksi`, X.totLabel);
  put(T, 4, t.units, X.totInt, sum('Jumlah', t.units)); put(T, 5, '', X.totRp); put(T, 6, '', X.totRp);
  put(T, 7, t.revenue, X.totRp, sum('Omzet', t.revenue)); put(T, 8, t.cost, X.totRp, sum('Total HPP', t.cost)); put(T, 9, t.profit, X.totRp, sum('Laba', t.profit));
  height(T, 22);

  return buildXlsx({
    name: 'Laporan Penjualan', landscape: true, rows, merges,
    cols: [6, 13, 9, 40, 10, 16, 16, 17, 17, 17],
    footer: `${meta.storeName} - Laporan Penjualan ${meta.period}`,
    printTitles: `$${H + 1}:$${H + 1}`,
    table: {
      name: 'Transaksi', ref: `A${H + 1}:J${T + 1}`, totalsRow: true, style: 'TableStyleLight7',
      columns: HEAD.map((name) => ({ name, ...(name === 'Tanggal' ? { totalsRowLabel: 'TOTAL' } : {}), ...(name === 'Produk' ? { totalsRowLabel: `${t.count} transaksi` } : {}), ...(['Jumlah', 'Omzet', 'Total HPP', 'Laba'].includes(name) ? { totalsRowFunction: 'sum' } : {}) })),
    },
 }, XLSX_STYLES);
}

async function exportReport(req, res) {
  const tz = safeTz(String(req.query.tz || 'Asia/Jakarta'));
  const range = parseRange(req.query);
  const scope = scopeWhere(req);
  const allUsers = req.user.role === 'admin' && !scope.user_id; // admin melihat gabungan semua pengguna
  const targetId = scope.user_id || req.user.id;
  const [rows, store, owner] = await Promise.all([
    Sale.findAll({
      where: { ...scope, sold_at: rangeWhere(range) }, include: [{ model: Product, as: 'product', attributes: ['name'] }], order: [['sold_at', 'ASC'], ['id', 'ASC']],
    }),
    allUsers ? null : Store.findOne({ where: { user_id: targetId } }),
    allUsers ? null : User.findByPk(targetId, { attributes: ['id', 'name'] }),
  ]);
  const names = allUsers ? new Map((await User.findAll({ where: { id: [...new Set(rows.map((r) => r.user_id))] }, attributes: ['id', 'name'] })).map((u) => [u.id, u.name])) : null;
  const calc = rows.map((r) => {
    const qty = Number(r.quantity), price = Number(r.unit_price), hpp = Number(r.unit_hpp);
    const product = r.product?.name || '(produk dihapus)';
    return { when: dateParts(new Date(r.sold_at), tz), name: allUsers ? `${product} · ${names.get(r.user_id) || '-'}` : product, qty, price, hpp, revenue: qty * price, cost: qty * hpp, profit: qty * (price - hpp) };
  });
  const now = dateParts(new Date(), tz);
  const meta = {
    storeName: allUsers ? 'Semua Pengguna' : store?.name || owner?.name || req.user.name, address: allUsers ? '' : store?.address || '', owner: allUsers ? 'Semua pengguna' : owner?.name || req.user.name,
    period: String(req.query.label || '').slice(0, 80) || `${dateParts(range.from, tz).dmy} - ${dateParts(new Date(range.to - 1), tz).dmy}`,
    printed: `${now.dmy} ${now.time}`,
  };
  const slug = `${meta.storeName}-${now.iso}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  if (req.query.format === 'xlsx') {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="laporan-${slug}.xlsx"`);
    return res.send(buildExcel(calc, meta));
  }
  if (req.query.format === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="laporan-${slug}.pdf"`);
    return res.send(buildPdf(calc, meta));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="laporan-${slug}.csv"`);
  res.send(buildCsv(calc, meta));
}

module.exports = { summary, exportReport };
