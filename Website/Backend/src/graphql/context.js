'use strict';
const { GraphQLError } = require('graphql');

/** Context tiap request GraphQL. Pengguna sudah diisi middleware optionalAuth (token Bearer atau cookie). */
const buildContext = async ({ req }) => ({ user: req.user || null });

/** Tolak request tanpa login dengan kode UNAUTHENTICATED (HTTP 401). */
function requireUser(ctx) {
  if (!ctx.user) {
    throw new GraphQLError('Silakan login terlebih dahulu.', { extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } } });
  }
  return ctx.user;
}

module.exports = { buildContext, requireUser };
