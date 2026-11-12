'use strict';
process.env.DB_NAME ||= 'hpp_test';
process.env.DB_USER ||= 'root';
process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const models = require('../src/models');
const { hashToken } = require('../src/lib/security');
const { createApp } = require('../src/app');

// Pengguna palsu supaya rute bisa diuji tanpa MySQL.
const accounts = {
  'user-token': { id: 1, name: 'Siti', email: 's@warung.com', role: 'user', status: 'active' },
  'admin-token': { id: 2, name: 'Admin', email: 'a@warung.com', role: 'admin', status: 'active' },
};
models.Session.findOne = async ({ where }) => {
  const token = Object.keys(accounts).find((t) => hashToken(t) === where.token_hash);
  return token ? { User: accounts[token], expires_at: new Date(Date.now() + 3600_000) } : null;
};
models.Category.findByPk = async (id) => (Number(id) === 1 ? { id: 1 } : null);

let app, server, base;
test.before(async () => {
  app = await createApp();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await app.locals.apollo.stop(); });

async function call(path, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* bukan JSON */ }
  return { status: res.status, json };
}

test('rute tidak dikenal mengembalikan 404 JSON', async () => {
  const r = await call('/api/tidak-ada');
  assert.equal(r.status, 404);
  assert.equal(r.json.error.code, 'NOT_FOUND');
});

test('JSON rusak mengembalikan 400, bukan 500', async () => {
  const r = await call('/api/auth/login', { method: 'POST', body: '{bad' });
  assert.equal(r.status, 400);
  assert.equal(r.json.error.code, 'BAD_REQUEST');
});

test('POST tanpa body mengembalikan 422, bukan 500', async () => {
  const r = await call('/api/auth/login', { method: 'POST' });
  assert.equal(r.status, 422);
});

test('rute terlindungi menolak permintaan tanpa token', async () => {
  assert.equal((await call('/api/products')).status, 401);
  assert.equal((await call('/api/admin/stats', { token: 'user-token' })).status, 403);
});

test('POST berbasis cookie tanpa X-Requested-With ditolak di rute berperan juga', async () => {
  const r = await call('/api/products', { method: 'POST', body: {}, headers: { cookie: 'sid=user-token' } });
  assert.equal(r.status, 403);
  assert.equal(r.json.error.code, 'CSRF');
});

test('/hpp/calculate menghitung dan menerima nominal berupa teks angka', async () => {
  const r = await call('/api/hpp/calculate', { method: 'POST', token: 'user-token', body: { portions: 10, selling_price: 15000, items: [{ kind: 'bahan', amount: '34000' }, { kind: 'biaya', amount: 18000 }] } });
  assert.equal(r.status, 200);
  assert.equal(r.json.data.hpp_total, 52000);
  assert.equal(r.json.data.hpp_per_portion, 5200);
});

test('/hpp/calculate menolak porsi 0 dan jenis biaya tidak dikenal', async () => {
  const a = await call('/api/hpp/calculate', { method: 'POST', token: 'user-token', body: { portions: 0, items: [] } });
  assert.equal(a.status, 422);
  const b = await call('/api/hpp/calculate', { method: 'POST', token: 'user-token', body: { portions: 1, items: [{ kind: 'lain', amount: 1 }] } });
  assert.equal(b.status, 422);
});

test('POST /products memvalidasi item sebelum menyentuh database', async () => {
  const base = { name: 'Nasi', portions: 2, selling_price: 10000 };
  const noName = await call('/api/products', { method: 'POST', token: 'user-token', body: { ...base, items: [{ kind: 'bahan', amount: 100 }] } });
  assert.equal(noName.status, 422);
  assert.ok(noName.json.error.details['items[0].name']);
  const badCat = await call('/api/products', { method: 'POST', token: 'user-token', body: { ...base, category_id: 99, items: [] } });
  assert.equal(badCat.status, 422);
  assert.ok(badCat.json.error.details.category_id);
});

test('PUT /store menolak format jam yang salah', async () => {
  models.Store.findOne = async () => ({ open_time: '08:00:00', close_time: '21:00:00', update: async () => {} });
  const r = await call('/api/store', { method: 'PUT', token: 'user-token', body: { open_time: '25:99' } });
  assert.equal(r.status, 422);
  const order = await call('/api/store', { method: 'PUT', token: 'user-token', body: { close_time: '07:00' } });
  assert.equal(order.status, 422);
});

test('PUT /settings menolak bahasa di luar daftar', async () => {
  const r = await call('/api/settings', { method: 'PUT', token: 'user-token', body: { language: 'xx' } });
  assert.equal(r.status, 422);
});

async function gql(query, token) {
  return call('/graphql', { method: 'POST', token, body: { query } });
}

test('GraphQL calculateHpp wajib login', async () => {
  const r = await gql('mutation{calculateHpp(portions:1,items:[{kind:"bahan",amount:100}]){hpp_total}}');
  assert.equal(r.status, 401);
  assert.equal(r.json.errors[0].extensions.code, 'UNAUTHENTICATED');
});

test('GraphQL calculateHpp memvalidasi porsi dan menghitung dengan benar', async () => {
  const bad = await gql('mutation{calculateHpp(portions:0,items:[]){hpp_total}}', 'user-token');
  assert.equal(bad.json.errors[0].extensions.code, 'BAD_USER_INPUT');
  const ok = await gql('mutation{calculateHpp(portions:10,selling_price:15000,items:[{kind:"bahan",amount:34000},{kind:"biaya",amount:18000}]){hpp_per_portion margin_percent}}', 'user-token');
  assert.equal(ok.json.data.calculateHpp.hpp_per_portion, 5200);
  assert.equal(ok.json.data.calculateHpp.margin_percent, 65.3);
});
