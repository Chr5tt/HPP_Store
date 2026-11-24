'use strict';

module.exports = `
  type HppCalculation {
    portions: Int!
    total_bahan: Float!
    total_biaya: Float!
    hpp_total: Float!
    hpp_per_portion: Float!
    selling_price: Float!
    profit_per_portion: Float!
    margin_percent: Float
    margin_level: String!
    suggested_price: Float!
  }

  extend type Mutation {
    calculateHpp(portions: Int!, items: [JSON!]!, selling_price: Float, target_margin: Float): HppCalculation!
  }
`;
