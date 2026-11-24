'use strict';
const { Category } = require('../../models');
const { requireUser } = require('../context');

module.exports = {
  Query: {
    categories: (_, __, ctx) => {
      requireUser(ctx);
      return Category.findAll({ where: { is_active: true }, order: [['sort_order', 'ASC']] });
    },
  },
};
