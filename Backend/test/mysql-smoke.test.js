'use strict';
process.env.DB_NAME ||= 'hpp_test';
process.env.DB_USER ||= 'root';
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
test('setiap atribut model dipetakan ke kolom bernama sama (tidak ada atribut yang berbagi kolom)', () => {
  for (const model of Object.values(models.sequelize.models)) {
    const cols = Object.entries(model.rawAttributes).map(([name, a]) => [name, a.field || name]);
    for (const [name, col] of cols) assert.equal(col, name, `${model.getTableName()}.${name} salah dipetakan ke ${col}`);
    assert.equal(new Set(cols.map((c) => c[1])).size, cols.length, `${model.getTableName()} punya kolom ganda`);
  }
});
test('hash bcrypt dari backend lama tetap bisa dipakai login', async () => {
  const bcrypt = require('bcryptjs');
  const { verifyPassword, needsRehash } = require('../src/lib/security');
  const old = await bcrypt.hash('Rahasia123', 4);
  assert.equal(await verifyPassword('Rahasia123', old), true);
  assert.equal(await verifyPassword('salah', old), false);
  assert.equal(needsRehash(old), true);
});
