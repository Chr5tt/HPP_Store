'use strict';
const { Product, Sale, Store, sequelize } = require('../models');
const { notifyAdmins, notifyUser } = require('../lib/notify');
const { check } = require('../lib/validate');
const { E } = require('../lib/errors');
const { idParam, audit } = require('../lib/http');

async function create(req, res) {
  const v = check(req.body, {
    quantity: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah' },
    sold_at: { type: 'datetime', label: 'Tanggal penjualan' },
  });
  const sale = await sequelize.transaction(async (t) => {
    // Kunci baris produk agar dua penjualan bersamaan tidak membuat stok minus.
    const p = await Product.findOne({ where: { id: idParam(req), user_id: req.user.id, deleted_at: null }, transaction: t, lock: t.LOCK.UPDATE });
    if (!p) throw E.notFound('Produk tidak ditemukan.');
    if (p.stock < v.quantity) {
      throw E.conflict('STOCK_INSUFFICIENT', p.stock > 0
        ? `Sisa porsi ${p.name} tinggal ${p.stock}. Kurangi jumlah atau tambah stok dulu.`
        : `Porsi ${p.name} sudah habis. Tambah stok dulu sebelum mencatat penjualan.`);
    }
    await p.decrement('stock', { by: v.quantity, transaction: t });
    // Harga jual dan HPP dicatat saat transaksi agar laporan lama tidak berubah.
    const created = await Sale.create({
      user_id: req.user.id, product_id: p.id, quantity: v.quantity, unit_price: p.selling_price, unit_hpp: p.hpp_per_portion,
      sold_at: v.sold_at ? new Date(v.sold_at) : new Date(),
    }, { transaction: t });
    created.productName = p.name;
    created.stockLeft = p.stock - v.quantity;
    return created;
  });
  const rp = (n) => `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(n))}`;
  await notifyAdmins({
    type: 'sale_created_admin', icon: 'receipt', color: 'green', title: `Penjualan baru oleh ${req.user.name}`,
    body: `${sale.productName} · ${sale.quantity} porsi · ${rp(sale.quantity * sale.unit_price)}\n\nPengguna: ${req.user.name} (${req.user.email})\nLaba: ${rp(sale.quantity * (sale.unit_price - sale.unit_hpp))}`,
  }, { pref: 'notif_admin_sale', excludeId: req.user.id });
  await notifyUser(req.user.id, 'notif_orders', {
    type: 'sale_created', icon: 'receipt', color: 'green', title: 'Penjualan baru tercatat',
    body: `${sale.productName} · ${sale.quantity} porsi · ${rp(sale.quantity * sale.unit_price)}\n\nLaba: ${rp(sale.quantity * (sale.unit_price - sale.unit_hpp))}\nSisa porsi: ${sale.stockLeft}`,
  });
  res.status(201).json({ data: sale });
}

async function list(req, res) {
  const rows = await Sale.findAll({
    where: { user_id: req.user.id }, include: [{ model: Product, as: 'product', attributes: ['name', 'emoji', 'deleted_at'] }],
    order: [['sold_at', 'DESC'], ['id', 'DESC']], limit: Math.min(200, Number(req.query.limit) || 50),
  });
  res.json({ data: rows });
}

/**
 * Hapus catatan penjualan yang salah input. Wajib menyertakan alasan; stok porsi dikembalikan
 * dan semua admin menerima notifikasi berisi rincian transaksi serta alasannya.
 */
async function remove(req, res) {
  const v = check(req.body, { reason: { type: 'string', required: true, min: 5, max: 500, label: 'Alasan' } });
  const tz = (() => { try { const z = String(req.body.tz || 'Asia/Jakarta'); new Intl.DateTimeFormat('id-ID', { timeZone: z }); return z; } catch { return 'Asia/Jakarta'; } })();
  const result = await sequelize.transaction(async (t) => {
    const sale = await Sale.findOne({ where: { id: idParam(req), user_id: req.user.id }, include: [{ model: Product, as: 'product', attributes: ['id', 'name'] }], transaction: t, lock: t.LOCK.UPDATE });
    if (!sale) throw E.notFound('Catatan penjualan tidak ditemukan.');
    const snapshot = { id: sale.id, product: sale.product?.name || '(produk dihapus)', quantity: Number(sale.quantity), unit_price: Number(sale.unit_price), sold_at: sale.sold_at };
    // Kembalikan porsi yang tadinya terpotong oleh penjualan ini.
    if (sale.product) await Product.increment('stock', { by: snapshot.quantity, where: { id: sale.product.id }, transaction: t });
    await sale.destroy({ transaction: t });

    const store = await Store.findOne({ where: { user_id: req.user.id }, attributes: ['name'], transaction: t });
    const when = new Date(snapshot.sold_at).toLocaleString('id-ID', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' });
    const omzet = new Intl.NumberFormat('id-ID').format(snapshot.quantity * snapshot.unit_price);
    await notifyAdmins({
      type: 'sale_deleted', icon: 'trash', color: 'red', title: `Penjualan dihapus oleh ${req.user.name}`,
      body: `Alasan: ${v.reason}\n\nPengguna: ${req.user.name} (${req.user.email})${store ? `\nWarung: ${store.name}` : ''}\nProduk: ${snapshot.product}\nJumlah: ${new Intl.NumberFormat('id-ID').format(snapshot.quantity)} porsi\nOmzet: Rp ${omzet}\nWaktu transaksi: ${when}`,
    }, { transaction: t });
    return snapshot;
  });
  await audit(req, 'sale.delete', 'sale', result.id, { ...result, reason: v.reason });
  res.json({ data: { deleted: true } });
}

module.exports = { create, list, remove };
