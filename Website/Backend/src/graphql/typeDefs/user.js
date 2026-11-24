'use strict';

module.exports = `
  type User {
    id: ID!
    name: String!
    email: String!
    phone: String
    role: String!
    status: String!
  }

  extend type Query {
    me: User
  }
`;
