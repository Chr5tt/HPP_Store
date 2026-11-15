'use strict';
const { Product, Sale } = require('../models');
const { check } = require('../lib/validate');
const { E } = require('../lib/errors');
const { idParam } = require('../lib/http');

async function create(req, res) {
  const p = await Product.findOne({ where: { id: idParam(req), user_id: req.user.id, deleted_at: null } });
  if (!p) throw E.notFound('Produk tidak ditemukan.');
  const v = check(req.body, {
    quantity: { type: 'int', required: true, min: 1, max: 1_000_000, label: 'Jumlah' },
    sold_at: { type: 'datetime', label: 'Tanggal penjualan' },
  });
  // Harga jual dan HPP dicatat saat transaksi agar laporan lama tidak berubah.
  const sale = await Sale.create({
    user_id: req.user.id, product_id: p.id, quantity: v.quantity, unit_price: p.selling_price, unit_hpp: p.hpp_per_portion,
    sold_at: v.sold_at ? new Date(v.sold_at) : new Date(),
  });
  res.status(201).json({ data: sale });
}

async function list(req, res) {
  const rows = await Sale.findAll({
    where: { user_id: req.user.id }, include: [{ model: Product, as: 'product', attributes: ['name', 'emoji'] }],
    order: [['sold_at', 'DESC'], ['id', 'DESC']], limit: Math.min(200, Number(req.query.limit) || 50),
  });
  res.json({ data: rows });
}

module.exports = { create, list };
