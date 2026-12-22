'use strict';
const { Category, Product, sequelize } = require('../models');
const { idParam, audit } = require('../lib/http');
const { check } = require('../lib/validate');
const { E } = require('../lib/errors');

async function list(req, res) {
  res.json({ data: await Category.findAll({ where: { is_active: true }, order: [['sort_order', 'ASC'], ['name', 'ASC']] }) });
}

/** Khusus admin. */
async function create(req, res) {
  const v = check(req.body, {
    name: { type: 'string', required: true, min: 2, max: 191, label: 'Nama kategori' },
    sort_order: { type: 'int', label: 'Urutan' },
  });
  const [row, created] = await Category.findOrCreate({ where: { name: v.name }, defaults: { is_active: true, sort_order: v.sort_order || 0 } });
  if (!created) throw E.conflict('CATEGORY_EXISTS', 'Kategori sudah ada.');
  res.status(201).json({ data: row });
}

/** Khusus admin. Produk yang memakai kategori ini menjadi "Tanpa kategori"; produk dan penjualannya tidak ikut terhapus. */
async function remove(req, res) {
  const cat = await Category.findByPk(idParam(req));
  if (!cat) throw E.notFound('Kategori tidak ditemukan.');
  const affected = await sequelize.transaction(async (t) => {
    const [n] = await Product.update({ category_id: null }, { where: { category_id: cat.id }, transaction: t });
    await cat.destroy({ transaction: t });
    return n;
  });
  await audit(req, 'category.delete', 'category', cat.id, { name: cat.name, products_affected: affected });
  res.json({ data: { deleted: true, affected } });
}

module.exports = { list, create, remove };
