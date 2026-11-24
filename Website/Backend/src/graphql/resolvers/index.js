'use strict';
const { GraphQLScalarType } = require('graphql');

const modules = [
  require('./scalars'),
  require('./user'),
  require('./category'),
  require('./product'),
  require('./sale'),
  require('./store'),
  require('./setting'),
  require('./hpp'),
];

/** Gabungkan resolver tiap modul: Query/Mutation/tipe yang sama dilebur, scalar dipakai apa adanya. */
function merge(parts) {
  const out = {};
  for (const part of parts) {
    for (const [name, value] of Object.entries(part)) {
      if (value instanceof GraphQLScalarType) out[name] = value;
      else out[name] = { ...(out[name] || {}), ...value };
    }
  }
  return out;
}

module.exports = merge(modules);
