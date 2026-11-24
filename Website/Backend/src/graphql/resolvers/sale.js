'use strict';
const { Product, Sale } = require('../../models');
const { requireUser } = require('../context');
const { iso } = require('./helpers');

module.exports = {
  Query: {
    sales: (_, __, ctx) => {
      requireUser(ctx);
      const where = ctx.user.role === 'admin' ? undefined : { user_id: ctx.user.id };
      return Sale.findAll({ where, include: [{ model: Product, as: 'product' }], order: [['sold_at', 'DESC']], limit: 200 });
    },
  },
  Sale: { sold_at: (o) => iso(o.sold_at) },
};
