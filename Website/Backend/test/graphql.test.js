'use strict';
process.env.DB_NAME ||= 'hpp_test';
process.env.DB_USER ||= 'root';
process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildSchema } = require('graphql');
const { makeExecutableSchema } = require('@graphql-tools/schema');
const models = require('../src/models');
const { hashToken } = require('../src/lib/security');
const { createApp } = require('../src/app');
const gql = require('../src/graphql');

const DOMAINS = ['user', 'category', 'product', 'sale', 'store', 'setting', 'hpp'];

test('struktur: setiap domain punya typeDefs dan resolver', () => {
  const dir = path.join(__dirname, '../src/graphql');
  for (const d of DOMAINS) {
    assert.ok(fs.existsSync(path.join(dir, 'typeDefs', `${d}.js`)), `typeDefs/${d}.js`);
    assert.ok(fs.existsSync(path.join(dir, 'resolvers', `${d}.js`)), `resolvers/${d}.js`);
  }
  assert.ok(fs.existsSync(path.join(dir, 'context.js')));
});

test('skema: typeDefs valid dan semua resolver cocok dengan skema', () => {
  assert.ok(buildSchema(gql.typeDefs));
  // makeExecutableSchema melempar error bila ada resolver untuk field yang tidak ada di skema.
  assert.doesNotThrow(() => makeExecutableSchema({ typeDefs: gql.typeDefs, resolvers: gql.resolvers }));
  const q = buildSchema(gql.typeDefs).getQueryType().getFields();
  assert.deepEqual(Object.keys(q).sort(), ['categories', 'me', 'product', 'products', 'sales', 'settings', 'store']);
  assert.deepEqual(Object.keys(buildSchema(gql.typeDefs).getMutationType().getFields()), ['calculateHpp']);
});

// ---------- Resolver lewat HTTP, dengan model di-stub ----------
const accounts = {
  'user-token': { id: 1, name: 'Siti', email: 's@warung.com', role: 'user', status: 'active' },
  'admin-token': { id: 2, name: 'Admin', email: 'a@warung.com', role: 'admin', status: 'active' },
};
models.Session.findOne = async ({ where }) => {
  const token = Object.keys(accounts).find((t) => hashToken(t) === where.token_hash);
  return token ? { User: accounts[token], expires_at: new Date(Date.now() + 3600_000) } : null;
};

let app, server, base;
test.before(async () => { app = await createApp(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`; });
test.after(async () => { server.close(); await app.locals.apollo.stop(); });

async function query(q, token) {
  const res = await fetch(`${base}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ query: q }) });
  return { status: res.status, json: await res.json() };
}
function stub(model, method, fn) { const orig = model[method]; model[method] = fn; return () => { model[method] = orig; }; }

test('me: tanpa login null, dengan login mengembalikan akun', async () => {
  assert.equal((await query('{ me { id } }')).json.data.me, null);
  assert.equal((await query('{ me { email } }', 'user-token')).json.data.me.email, 's@warung.com');
});

test('categories dan settings wajib login (UNAUTHENTICATED, HTTP 401)', async () => {
  for (const f of ['categories { id }', 'settings { language }', 'store { id }', 'products { id }', 'sales { id }']) {
    const r = await query(`{ ${f} }`);
    assert.equal(r.status, 401, f);
    assert.equal(r.json.errors[0].extensions.code, 'UNAUTHENTICATED', f);
  }
});

test('products: pemilik dibatasi ke produk sendiri, admin melihat semua', async () => {
  const seen = [];
  const restore = stub(models.Product, 'findAll', async (o) => { seen.push(o.where); return []; });
  try {
    await query('{ products { id } }', 'user-token');
    await query('{ products { id } }', 'admin-token');
    assert.deepEqual(seen[0], { deleted_at: null, user_id: 1 });
    assert.deepEqual(seen[1], { deleted_at: null });
  } finally { restore(); }
});

test('product(id): dibatasi per peran dan menyertakan relasi', async () => {
  const seen = [];
  const restore = stub(models.Product, 'findOne', async (o) => { seen.push(o); return null; });
  try {
    await query('{ product(id: "7") { id } }', 'user-token');
    await query('{ product(id: "7") { id } }', 'admin-token');
    assert.deepEqual(seen[0].where, { id: '7', deleted_at: null, user_id: 1 });
    assert.deepEqual(seen[1].where, { id: '7', deleted_at: null });
    assert.deepEqual(seen[0].include.map((i) => i.as), ['category', 'items', 'history']);
  } finally { restore(); }
});

test('sales: dibatasi per peran dan tanggal tampil sebagai ISO', async () => {
  const seen = [];
  const sold = new Date('2026-11-15T07:32:00.000Z');
  const restore = stub(models.Sale, 'findAll', async (o) => { seen.push(o.where); return [{ id: 1, product_id: 1, quantity: 2, unit_price: 1000, unit_hpp: 500, sold_at: sold }]; });
  try {
    const r = await query('{ sales { quantity sold_at } }', 'user-token');
    await query('{ sales { id } }', 'admin-token');
    assert.deepEqual(r.json.data.sales, [{ quantity: 2, sold_at: '2026-11-15T07:32:00.000Z' }]);
    assert.deepEqual(seen[0], { user_id: 1 });
    assert.equal(seen[1], undefined);
  } finally { restore(); }
});

test('categories, store, dan settings memakai akun yang login', async () => {
  const seen = {};
  const restores = [
    stub(models.Category, 'findAll', async (o) => { seen.cat = o.where; return [{ id: 1, name: 'Makanan', is_active: true, sort_order: 1 }]; }),
    stub(models.Store, 'findOne', async (o) => { seen.store = o.where; return { id: 1, name: 'Warung Siti' }; }),
    stub(models.UserSetting, 'findByPk', async (id) => { seen.settings = id; return { user_id: id, language: 'en' }; }),
  ];
  try {
    const r = await query('{ categories { name } store { name } settings { language } }', 'user-token');
    assert.deepEqual(r.json.data, { categories: [{ name: 'Makanan' }], store: { name: 'Warung Siti' }, settings: { language: 'en' } });
    assert.deepEqual(seen.cat, { is_active: true });
    assert.deepEqual(seen.store, { user_id: 1 });
    assert.equal(seen.settings, 1);
  } finally { restores.forEach((f) => f()); }
});
