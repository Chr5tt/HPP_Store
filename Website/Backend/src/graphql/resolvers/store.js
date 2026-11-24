'use strict';
const { Store } = require('../../models');
const { requireUser } = require('../context');

module.exports = {
  Query: {
    store: (_, __, ctx) => {
      requireUser(ctx);
      return Store.findOne({ where: { user_id: ctx.user.id } });
    },
  },
};
