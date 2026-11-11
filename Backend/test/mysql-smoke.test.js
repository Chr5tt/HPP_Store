'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate } = require('../src/lib/hpp');
const models = require('../src/models');
  
test('model Sequelize memetakan seluruh tabel MySQL WarungKu', () => {
  const expected = ['users','sessions','stores','user_settings','categories','products','product_costs','hpp_history','sales','notifications','audit_logs','app_settings'];
  const actual = Object.values(models).filter(x => x && x.tableName).map(x => x.tableName);
  for (const table of expected) assert.ok(actual.includes(table), `model untuk tabel ${table} harus tersedia`);
});
test('kalkulasi HPP tetap sesuai hasil backend lama', () => {
  const result = calculate({ portions:10, items:[{kind:'bahan',amount:34000},{kind:'biaya',amount:18000}], selling_price:15000 });
  assert.equal(result.hpp_total,52000);
  assert.equal(result.hpp_per_portion,5200);
  assert.equal(result.profit_per_portion,9800);
  assert.equal(result.margin_percent,65.3);
});
test('GraphQL schema dapat diparse oleh Apollo/GraphQL', () => {
  const { buildSchema } = require('graphql');
  const { typeDefs } = require('../src/graphql/schema');
  assert.ok(buildSchema(typeDefs));
});
