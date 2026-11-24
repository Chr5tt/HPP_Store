'use strict';
// GraphQL dipecah per bagian:
//   typeDefs/   definisi skema (SDL), satu file per domain
//   resolvers/  logika pengambilan data, satu file per domain
//   context.js  context request dan pemeriksaan login
module.exports = {
  typeDefs: require('./typeDefs'),
  resolvers: require('./resolvers'),
  ...require('./context'),
};
