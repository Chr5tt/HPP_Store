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

// ---------- Admin: produk, profil pengguna, overview ----------

test('admin boleh mengubah produk siapa pun; pengguna biasa hanya produknya sendiri', async () => {
  const seen = [];
  const original = models.Product.findOne;
  models.Product.findOne = async (opts) => { seen.push(opts.where); return { id: 7, update: async () => {} }; };
  try {
    const body = { name: 'Nasi', portions: 2, selling_price: 10000, items: [{ kind: 'bahan', amount: 100 }] };
    const asAdmin = await call('/api/products/7', { method: 'PUT', token: 'admin-token', body });
    assert.equal(asAdmin.status, 422); // lolos pemeriksaan role, berhenti di validasi (item tanpa nama)
    const asUser = await call('/api/products/7', { method: 'PUT', token: 'user-token', body });
    assert.equal(asUser.status, 422);
    assert.equal(seen[0].user_id, undefined, 'admin tidak dibatasi user_id');
    assert.equal(seen[1].user_id, 1, 'pengguna dibatasi ke user_id sendiri');
  } finally { models.Product.findOne = original; }
});

test('admin boleh menghapus produk; tanpa token ditolak', async () => {
  const original = models.Product.findOne;
  models.Product.findOne = async () => ({ id: 7, update: async () => {} });
  try {
    assert.equal((await call('/api/products/7', { method: 'DELETE', token: 'admin-token' })).status, 200);
    assert.equal((await call('/api/products/7', { method: 'DELETE' })).status, 401);
  } finally { models.Product.findOne = original; }
});

test('POST /products tetap hanya untuk pemilik warung', async () => {
  assert.equal((await call('/api/products', { method: 'POST', token: 'admin-token', body: {} })).status, 403);
});

test('GET /admin/users/:id mengembalikan akun, toko, dan statistik', async () => {
  const saved = { u: models.User.findByPk, s: models.Store.findOne, c: models.Product.count, f: models.Sale.findOne };
  models.User.findByPk = async () => ({ id: 3, name: 'Budi', email: 'b@x.com', phone: '', address: '', role: 'user', status: 'active', must_change_password: false });
  models.Store.findOne = async () => ({ id: 1, name: 'Warung Budi' });
  models.Product.count = async () => 4;
  models.Sale.findOne = async () => ({ units: '12', revenue: '180000' });
  try {
    const r = await call('/api/admin/users/3', { token: 'admin-token' });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.user.email, 'b@x.com');
    assert.equal(r.json.data.user.password_hash, undefined);
    assert.deepEqual(r.json.data.stats, { products: 4, units: 12, revenue: 180000 });
    assert.equal((await call('/api/admin/users/3', { token: 'user-token' })).status, 403);
    assert.equal((await call('/api/admin/users/abc', { token: 'admin-token' })).status, 404);
  } finally { models.User.findByPk = saved.u; models.Store.findOne = saved.s; models.Product.count = saved.c; models.Sale.findOne = saved.f; }
});

test('GET /admin/overview menghitung omzet harian dan produk terlaris', async () => {
  const original = models.sequelize.query;
  const sql = [];
  models.sequelize.query = async (q, opts) => {
    sql.push({ q, opts });
    return /DATE_FORMAT/.test(q) ? [{ day: '2026-11-15', units: '5', revenue: '75000', profit: '40000' }] : [{ id: 1, name: 'Nasi', emoji: 'noodle', units: '30' }];
  };
  try {
    const r = await call('/api/admin/overview?days=7&tz=420', { token: 'admin-token' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.data.daily, [{ day: '2026-11-15', units: 5, revenue: 75000, profit: 40000 }]);
    assert.equal(r.json.data.top_products[0].units, 30);
    assert.equal(sql[0].opts.replacements.tz, 420);
    assert.equal(sql[0].opts.replacements.span, 8);
    const clamped = await call('/api/admin/overview?days=999&tz=99999', { token: 'admin-token' });
    assert.equal(clamped.json.data.days, 31);
    assert.equal(sql[2].opts.replacements.tz, 840);
    assert.equal((await call('/api/admin/overview', { token: 'user-token' })).status, 403);
  } finally { models.sequelize.query = original; }
});
