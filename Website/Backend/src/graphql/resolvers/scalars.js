'use strict';
const { GraphQLScalarType, Kind } = require('graphql');

function parseJsonLiteral(ast) {
  switch (ast.kind) {
    case Kind.STRING: return ast.value;
    case Kind.INT:
    case Kind.FLOAT: return Number(ast.value);
    case Kind.BOOLEAN: return ast.value;
    case Kind.NULL: return null;
    case Kind.LIST: return ast.values.map(parseJsonLiteral);
    case Kind.OBJECT: return Object.fromEntries(ast.fields.map((f) => [f.name.value, parseJsonLiteral(f.value)]));
    default: return undefined;
  }
}

const JSONScalar = new GraphQLScalarType({
  name: 'JSON',
  serialize: (v) => v,
  parseValue: (v) => v,
  parseLiteral: parseJsonLiteral,
});

module.exports = { JSON: JSONScalar };
