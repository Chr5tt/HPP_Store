'use strict';
const { UserSetting } = require('../../models');
const { requireUser } = require('../context');

module.exports = {
  Query: {
    settings: (_, __, ctx) => {
      requireUser(ctx);
      return UserSetting.findByPk(ctx.user.id);
    },
  },
};
