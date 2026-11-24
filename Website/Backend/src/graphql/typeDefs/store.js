'use strict';

module.exports = `
  type Store {
    id: ID!
    name: String!
    open_time: String
    close_time: String
    address: String
  }

  extend type Query {
    store: Store
  }
`;
