'use strict';

module.exports = `
  type Sale {
    id: ID!
    product_id: ID!
    quantity: Int!
    unit_price: Float!
    unit_hpp: Float!
    sold_at: String
    product: Product
  }

  extend type Query {
    sales: [Sale!]!
  }
`;
