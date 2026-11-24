'use strict';
const { Category, Product, ProductCost, HppHistory } = require('../../models');
const { requireUser } = require('../context');
const { iso } = require('./helpers');

const include = () => [
  { model: Category, as: 'category' },
  { model: ProductCost, as: 'items' },
  { model: HppHistory, as: 'history' },
];

/** Pemilik warung hanya melihat produknya sendiri. Admin melihat semuanya. */
const scope = (user) => (user.role === 'user' ? { user_id: user.id } : {});

module.exports = {
  Query: {
    products: (_, __, ctx) => {
      requireUser(ctx);
      return Product.findAll({ where: { deleted_at: null, ...scope(ctx.user) }, include: include(), order: [['created_at', 'DESC']] });
    },
    product: (_, { id }, ctx) => {
      requireUser(ctx);
      return Product.findOne({ where: { id, deleted_at: null, ...scope(ctx.user) }, include: include() });
    },
  },
  HppHistory: { created_at: (o) => iso(o.created_at) },
};
