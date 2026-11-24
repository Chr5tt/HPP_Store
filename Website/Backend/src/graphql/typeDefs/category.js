'use strict';

module.exports = `
  type Category {
    id: ID!
    name: String!
    is_active: Boolean
    sort_order: Int
  }

  extend type Query {
    categories: [Category!]!
  }
`;
