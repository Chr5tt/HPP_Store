'use strict';
const { Category } = require('../models');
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

module.exports = { list, create };
