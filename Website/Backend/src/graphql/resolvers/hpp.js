'use strict';
const { GraphQLError } = require('graphql');
const { calculateChecked } = require('../../lib/hpp');
const { HttpError } = require('../../lib/errors');
const { requireUser } = require('../context');

module.exports = {
  Mutation: {
    calculateHpp: (_, args, ctx) => {
      requireUser(ctx);
      try {
        return calculateChecked(args);
      } catch (e) {
        if (e instanceof HttpError) throw new GraphQLError(e.message, { extensions: { code: 'BAD_USER_INPUT', details: e.details } });
        throw e;
      }
    },
  },
};
