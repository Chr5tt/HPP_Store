'use strict';

module.exports = `
  type Product {
    id: ID!
    user_id: ID!
    category_id: ID
    name: String!
    emoji: String
    portions: Int!
    stock: Int!
    selling_price: Float!
    total_bahan: Float
    total_biaya: Float
    hpp_total: Float
    hpp_per_portion: Float
    profit_per_portion: Float
    margin_percent: Float
    category: Category
    items: [ProductCost!]
    history: [HppHistory!]
  }

  type ProductCost {
    id: ID!
    kind: String!
    name: String!
    emoji: String
    amount: Float!
    sort_order: Int
  }

  type HppHistory {
    id: ID!
    hpp_per_portion: Float!
    selling_price: Float!
    margin_percent: Float
    created_at: String
  }

  extend type Query {
    products: [Product!]!
    product(id: ID!): Product
  }
`;
