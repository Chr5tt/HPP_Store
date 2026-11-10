'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { loadConfig } = require('../src/config');
const { openDb } = require('../src/db');
const { bootstrap } = require('../src/bootstrap');
const { createApp } = require('../src/app');

let server;
let base;
let db;
const ADMIN = { email: 'admin@test.id', password: 'Admin12345' };

async function call(method, path, { token, body, headers = {}, raw } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    h['Content-Type'] = h['Content-Type'] || 'application/json';
    payload = raw ? body : JSON.stringify(body);
  }
  const res = await fetch(base + path, { method, headers: h, body: payload });
  const type = res.headers.get('content-type') || '';
  let data = null;
  if (type.includes('application/json')) data = await res.json();
  else if (res.status !== 204) data = Buffer.from(await res.arrayBuffer());
  return { status: res.status, data, headers: res.headers };
}

async function login(email, password) {
  const r = await call('POST', '/api/auth/login', { body: { email, password } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.data.token;
}

async function registerUser(name, email) {
  const r = await call('POST', '/api/auth/register', { body: { name, email, password: 'Rahasia123', store_name: `Warung ${name}` } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.data.token;
}

const nasiGoreng = (overrides = {}) => ({
  name: 'Nasi Goreng Spesial', emoji: '🍜', portions: 10, selling_price: 15000,
  items: [
    { kind: 'bahan', name: 'Beras 500g', amount: 6000 },
    { kind: 'bahan', name: 'Telur 10 butir', amount: 20000 },
    { kind: 'bahan', name: 'Bumbu-bumbu', amount: 8000 },
    { kind: 'biaya', name: 'Gas & Listrik', amount: 5000 },
    { kind: 'biaya', name: 'Tenaga Kerja', amount: 10000 },
    { kind: 'biaya', name: 'Kemasan', amount: 3000 },
  ],
  ...overrides,
});

before(async () => {
  const config = loadConfig({
    quiet: true,
    admin: { name: 'Admin Test', email: ADMIN.email, password: ADMIN.password },
    rateLimit: { apiPerMinute: 10000, loginPerWindow: 50, loginWindowMinutes: 15 },
  });
  db = openDb(':memory:');
  await bootstrap(db, config);
  ({ server } = createApp({ db, config }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

/* ------------------------------------------------------------------ */
test('health dan konfigurasi publik', async () => {
  assert.equal((await call('GET', '/api/health')).status, 200);
  const c = await call('GET', '/api/public/config');
  assert.equal(c.data.data.registration_open, true);
});

test('registrasi: validasi, sukses, duplikat', async () => {
  let r = await call('POST', '/api/auth/register', { body: { name: 'A', email: 'bukan-email', password: '123' } });
  assert.equal(r.status, 422);
  assert.ok(r.data.error.details.name && r.data.error.details.email);

  r = await call('POST', '/api/auth/register', { body: { name: 'Bu Siti', email: 'siti@test.id', password: 'hurufsaja' } });
  assert.equal(r.status, 422);
  assert.match(r.data.error.details.password, /angka/);

  r = await call('POST', '/api/auth/register', { body: { name: 'Bu Siti', email: 'SITI@test.id', password: 'Rahasia123', store_name: 'Warung Siti' } });
  assert.equal(r.status, 201);
  assert.equal(r.data.data.user.role, 'user');
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  assert.equal(r.data.data.user.email, 'siti@test.id');
  assert.equal(r.data.data.user.password_hash, undefined);

  r = await call('POST', '/api/auth/register', { body: { name: 'Siti Lain', email: 'siti@test.id', password: 'Rahasia123' } });
  assert.equal(r.status, 409);
  assert.equal(r.data.error.code, 'EMAIL_TAKEN');
});

test('login: gagal, kunci akun setelah 5 percobaan salah', async () => {
  await registerUser('Pak Budi', 'budi@test.id');
  let r = await call('POST', '/api/auth/login', { body: { email: 'budi@test.id', password: 'salah12345' } });
  assert.equal(r.status, 401);
  assert.equal(r.data.error.code, 'INVALID_CREDENTIALS');
  r = await call('POST', '/api/auth/login', { body: { email: 'tidakada@test.id', password: 'salah12345' } });
  assert.equal(r.status, 401);
  for (let i = 0; i < 4; i++) await call('POST', '/api/auth/login', { body: { email: 'budi@test.id', password: 'salah12345' } });
  r = await call('POST', '/api/auth/login', { body: { email: 'budi@test.id', password: 'Rahasia123' } });
  assert.equal(r.status, 429, 'akun harus terkunci walau password benar');
  assert.ok(r.headers.get('retry-after'));
});

test('akses: tanpa token 401, token ngawur 401', async () => {
  assert.equal((await call('GET', '/api/products')).status, 401);
  assert.equal((await call('GET', '/api/products', { token: 'ngawur' })).status, 401);
  assert.equal((await call('GET', '/api/admin/users')).status, 401);
});

test('peran: User tidak bisa ke endpoint Admin, Admin tidak bisa ke endpoint User', async () => {
  const userToken = await registerUser('Ani', 'ani@test.id');
  const adminToken = await login(ADMIN.email, ADMIN.password);

  for (const path of ['/api/admin/users', '/api/admin/stats', '/api/admin/audit-logs', '/api/admin/categories', '/api/admin/products']) {
    assert.equal((await call('GET', path, { token: userToken })).status, 403, `User harus ditolak di ${path}`);
  }
  assert.equal((await call('POST', '/api/admin/notifications/broadcast', { token: userToken, body: { title: 'x y', body: 'x y' } })).status, 403);

  for (const path of ['/api/products', '/api/dashboard', '/api/reports/summary', '/api/sales', '/api/store']) {
    assert.equal((await call('GET', path, { token: adminToken })).status, 403, `Admin harus ditolak di ${path}`);
  }
  assert.equal((await call('GET', '/api/admin/stats', { token: adminToken })).status, 200);
  assert.equal((await call('GET', '/api/dashboard', { token: userToken })).status, 200);
});

test('CSRF: sesi cookie tanpa X-Requested-With ditolak untuk POST', async () => {
  const r = await call('POST', '/api/auth/login', { body: { email: ADMIN.email, password: ADMIN.password } });
  const cookie = r.headers.get('set-cookie').split(';')[0];
  const bad = await call('POST', '/api/auth/logout', { headers: { Cookie: cookie } });
  assert.equal(bad.status, 403);
  assert.equal(bad.data.error.code, 'CSRF');
  const me = await call('GET', '/api/auth/me', { headers: { Cookie: cookie } });
  assert.equal(me.status, 200);
  const good = await call('POST', '/api/auth/logout', { headers: { Cookie: cookie, 'X-Requested-With': 'XMLHttpRequest' } });
  assert.equal(good.status, 200);
  assert.equal((await call('GET', '/api/auth/me', { headers: { Cookie: cookie } })).status, 401);
});

test('HPP: kalkulasi cocok dengan referensi (Rp 52.000, 5.200/porsi, margin 65,3%)', async () => {
  const token = await registerUser('Calc', 'calc@test.id');
  const r = await call('POST', '/api/hpp/calculate', { token, body: nasiGoreng() });
  assert.equal(r.status, 200);
  const d = r.data.data;
  assert.equal(d.total_bahan, 34000);
  assert.equal(d.total_biaya, 18000);
  assert.equal(d.hpp_total, 52000);
  assert.equal(d.hpp_per_portion, 5200);
  assert.equal(d.profit_per_portion, 9800);
  assert.equal(d.margin_percent, 65.3);
  assert.equal(d.margin_level, 'good');

  const loss = await call('POST', '/api/hpp/calculate', { token, body: nasiGoreng({ selling_price: 4000 }) });
  assert.equal(loss.data.data.margin_level, 'loss');
  assert.ok(loss.data.data.margin_percent < 0);
  const zero = await call('POST', '/api/hpp/calculate', { token, body: nasiGoreng({ selling_price: 0 }) });
  assert.equal(zero.data.data.margin_percent, null);

  const bad = await call('POST', '/api/hpp/calculate', { token, body: nasiGoreng({ portions: 0 }) });
  assert.equal(bad.status, 422);
  const badItem = await call('POST', '/api/hpp/calculate', { token, body: nasiGoreng({ items: [{ kind: 'lain', name: 'x', amount: -5 }] }) });
  assert.equal(badItem.status, 422);
  assert.ok(badItem.data.error.details['items[0].kind'] && badItem.data.error.details['items[0].amount']);
});

test('produk: CRUD, kategori, duplikat, isolasi antar user, hapus lunak', async () => {
  const a = await registerUser('Pemilik A', 'pa@test.id');
  const b = await registerUser('Pemilik B', 'pb@test.id');
  const cats = (await call('GET', '/api/categories', { token: a })).data.data;
  assert.deepEqual(cats.map((c) => c.name), ['Makanan', 'Minuman', 'Snack']);

  let r = await call('POST', '/api/products', { token: a, body: nasiGoreng({ category_id: cats[0].id }) });
  assert.equal(r.status, 201);
  const p = r.data.data;
  assert.equal(p.hpp_per_portion, 5200);
  assert.equal(p.margin_percent, 65.3);
  assert.equal(p.category.name, 'Makanan');
  assert.equal(p.items.length, 6);
  assert.equal(p.history.length, 1);

  r = await call('POST', '/api/products', { token: a, body: nasiGoreng({ name: 'nasi goreng spesial' }) });
  assert.equal(r.status, 409);
  assert.equal(r.data.error.code, 'PRODUCT_NAME_TAKEN');
  r = await call('POST', '/api/products', { token: b, body: nasiGoreng() });
  assert.equal(r.status, 201, 'nama sama boleh untuk pemilik berbeda');
  const bId = r.data.data.id;

  r = await call('POST', '/api/products', { token: a, body: nasiGoreng({ name: 'X Produk', category_id: 9999 }) });
  assert.equal(r.status, 422);

  assert.equal((await call('GET', `/api/products/${p.id}`, { token: b })).status, 404);
  assert.equal((await call('PUT', `/api/products/${p.id}`, { token: b, body: nasiGoreng() })).status, 404);
  assert.equal((await call('DELETE', `/api/products/${p.id}`, { token: b })).status, 404);
  assert.equal((await call('POST', `/api/products/${p.id}/sales`, { token: b, body: { quantity: 1 } })).status, 404);
  assert.equal((await call('GET', `/api/products/${bId}`, { token: a })).status, 404);

  r = await call('PUT', `/api/products/${p.id}`, { token: a, body: nasiGoreng({ selling_price: 18000 }) });
  assert.equal(r.status, 200);
  assert.equal(r.data.data.profit_per_portion, 12800);
  assert.equal(r.data.data.margin_percent, 71.1);
  assert.equal(r.data.data.history.length, 2);

  r = await call('GET', '/api/products?q=goreng', { token: a });
  assert.equal(r.data.meta.total, 1);
  r = await call('GET', `/api/products?category_id=${cats[1].id}`, { token: a });
  assert.equal(r.data.meta.total, 0);
  r = await call('GET', '/api/products?sort=margin_desc', { token: a });
  assert.equal(r.status, 200);

  await call('POST', `/api/products/${p.id}/sales`, { token: a, body: { quantity: 3 } });
  assert.equal((await call('DELETE', `/api/products/${p.id}`, { token: a })).status, 200);
  assert.equal((await call('GET', `/api/products/${p.id}`, { token: a })).status, 404);
  assert.equal((await call('GET', '/api/products', { token: a })).data.meta.total, 0);
  const kept = db.prepare('SELECT COUNT(*) AS n FROM sales WHERE product_id = ?').get(p.id).n;
  assert.equal(kept, 1, 'riwayat penjualan tetap ada setelah produk dihapus');
  r = await call('POST', '/api/products', { token: a, body: nasiGoreng() });
  assert.equal(r.status, 201, 'nama produk yang sudah dihapus bisa dipakai lagi');
});

test('penjualan, dashboard, laporan, dan ekspor', async () => {
  const token = await registerUser('Lapor', 'lapor@test.id');
  const cats = (await call('GET', '/api/categories', { token })).data.data;
  const p1 = (await call('POST', '/api/products', { token, body: nasiGoreng({ category_id: cats[0].id }) })).data.data;
  const p2 = (await call('POST', '/api/products', { token, body: {
    name: 'Es Teh Manis', emoji: '🥤', portions: 10, selling_price: 5000, category_id: cats[1].id,
    items: [{ kind: 'bahan', name: 'Teh & gula', amount: 11000 }, { kind: 'biaya', name: 'Gelas', amount: 4000 }],
  } })).data.data;
  assert.equal(p2.hpp_per_portion, 1500);

  let r = await call('POST', `/api/products/${p1.id}/sales`, { token, body: { quantity: 4 } });
  assert.equal(r.status, 201);
  assert.equal(r.data.data.profit, 9800 * 4);
  r = await call('POST', `/api/products/${p2.id}/sales`, { token, body: { quantity: 10 } });
  const saleId = r.data.data.id;
  const lastMonth = new Date(Date.now() - 35 * 86400_000).toISOString();
  await call('POST', `/api/products/${p2.id}/sales`, { token, body: { quantity: 5, sold_at: lastMonth } });

  assert.equal((await call('POST', `/api/products/${p1.id}/sales`, { token, body: { quantity: 0 } })).status, 422);
  assert.equal((await call('POST', `/api/products/${p1.id}/sales`, { token, body: { quantity: 1, sold_at: new Date(Date.now() + 86400_000).toISOString() } })).status, 422);

  r = await call('GET', '/api/dashboard', { token });
  const d = r.data.data;
  assert.equal(d.stats.total_products, 2);
  assert.equal(d.stats.units_month >= 14 - 0, true);
  assert.equal(d.stats.units_today, 14);
  assert.equal(d.stats.total_hpp_month, 4 * 5200 + 10 * 1500);
  assert.equal(d.chart.length, 6);
  assert.equal(d.top_products[0].name, 'Es Teh Manis');
  assert.equal(d.top_products[0].units, 10);
  assert.equal(d.stats.avg_margin, Math.round(((65.3 + 70) / 2) * 10) / 10);

  r = await call('GET', '/api/reports/summary?months=6', { token });
  assert.equal(r.data.data.monthly.length, 6);
  assert.equal(r.data.data.leaderboard[0].name, 'Es Teh Manis');
  assert.equal(r.data.data.totals.revenue_month, 4 * 15000 + 10 * 5000);
  assert.equal((await call('GET', '/api/reports/summary?months=99', { token })).status, 400);

  r = await call('GET', '/api/reports/export?format=pdf', { token });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.equal(r.data.subarray(0, 5).toString(), '%PDF-');
  assert.match(r.headers.get('content-disposition'), /laporan-hpp-\d{4}-\d{2}-\d{2}\.pdf/);
  assert.ok(r.data.toString('latin1').includes('%%EOF'));

  r = await call('GET', '/api/reports/export?format=csv', { token });
  assert.equal(r.status, 200);
  const csv = r.data.toString('utf8');
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Nasi Goreng Spesial,Makanan,10,52000,5200,15000,9800,65.3,4'));
  assert.equal((await call('GET', '/api/reports/export?format=xls', { token })).status, 400);

  assert.equal((await call('DELETE', `/api/sales/${saleId}`, { token })).status, 200);
  assert.equal((await call('DELETE', `/api/sales/${saleId}`, { token })).status, 404);
  r = await call('GET', '/api/sales', { token });
  assert.equal(r.data.meta.total, 2);
});

test('CSV: nama produk berawalan rumus dinetralkan', async () => {
  const token = await registerUser('Inject', 'inject@test.id');
  await call('POST', '/api/products', { token, body: nasiGoreng({ name: '=HYPERLINK("http://x")' }) });
  const csv = (await call('GET', '/api/reports/export?format=csv', { token })).data.toString('utf8');
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`));
});

test('notifikasi: dibuat otomatis, bisa ditandai dibaca', async () => {
  const token = await registerUser('Notif', 'notif@test.id');
  await call('POST', '/api/products', { token, body: nasiGoreng({ selling_price: 6500 }) });
  let r = await call('GET', '/api/notifications', { token });
  const titles = r.data.data.map((n) => n.title);
  assert.ok(titles.includes('HPP Berhasil Disimpan'));
  assert.ok(titles.includes('Margin Produk Rendah'), 'margin 20% harus memicu peringatan');
  assert.ok(r.data.meta.unread_count >= 3);
  const first = r.data.data[0];
  assert.equal((await call('POST', `/api/notifications/${first.id}/read`, { token })).status, 200);
  assert.equal((await call('POST', '/api/notifications/999999/read', { token })).status, 404);
  assert.equal((await call('POST', '/api/notifications/read-all', { token })).status, 200);
  r = await call('GET', '/api/notifications?unread=1', { token });
  assert.equal(r.data.data.length, 0);
});

test('profil, toko, pengaturan, dan ganti password', async () => {
  const token = await registerUser('Profil', 'profil@test.id');
  let r = await call('PUT', '/api/profile', { token, body: { name: 'Siti Rahmawati', phone: '0812-3456-7890', address: 'Jl. Merdeka No. 45' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.data.name, 'Siti Rahmawati');
  assert.equal((await call('PUT', '/api/profile', { token, body: { email: 'siti@test.id' } })).status, 409);
  assert.equal((await call('PUT', '/api/profile', { token, body: {} })).status, 400);

  r = await call('PUT', '/api/store', { token, body: { name: 'Warung Siti', open_time: '07:30', close_time: '21:00' } });
  assert.equal(r.data.data.open_time, '07:30');
  assert.equal((await call('PUT', '/api/store', { token, body: { open_time: '22:00' } })).status, 422);
  assert.equal((await call('PUT', '/api/store', { token, body: { open_time: '25:99' } })).status, 422);

  r = await call('PUT', '/api/settings', { token, body: { dark_mode: true, notif_weekly: true, language: 'en' } });
  assert.equal(r.data.data.dark_mode, true);
  assert.equal(r.data.data.language, 'en');
  assert.equal((await call('PUT', '/api/settings', { token, body: { language: 'fr' } })).status, 422);

  const second = await login('profil@test.id', 'Rahasia123');
  r = await call('POST', '/api/auth/change-password', { token, body: { current_password: 'salahsalah1', new_password: 'BaruLagi456', confirm_password: 'BaruLagi456' } });
  assert.equal(r.status, 422);
  r = await call('POST', '/api/auth/change-password', { token, body: { current_password: 'Rahasia123', new_password: 'BaruLagi456', confirm_password: 'Beda12345' } });
  assert.equal(r.status, 422);
  r = await call('POST', '/api/auth/change-password', { token, body: { current_password: 'Rahasia123', new_password: 'Rahasia123', confirm_password: 'Rahasia123' } });
  assert.equal(r.status, 422);
  r = await call('POST', '/api/auth/change-password', { token, body: { current_password: 'Rahasia123', new_password: 'BaruLagi456', confirm_password: 'BaruLagi456' } });
  assert.equal(r.status, 200);
  assert.equal((await call('GET', '/api/auth/me', { token })).status, 200, 'sesi saat ini tetap aktif');
  assert.equal((await call('GET', '/api/auth/me', { token: second })).status, 401, 'sesi lain dicabut');
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'profil@test.id', password: 'Rahasia123' } })).status, 401);
  await login('profil@test.id', 'BaruLagi456');
});

test('admin: kelola pengguna, password sementara, nonaktifkan, perlindungan diri', async () => {
  const admin = await login(ADMIN.email, ADMIN.password);
  let r = await call('POST', '/api/admin/users', { token: admin, body: { name: 'Karyawan Baru', email: 'baru@test.id', role: 'user', store_name: 'Kantin Baru' } });
  assert.equal(r.status, 201);
  const uid = r.data.data.user.id;
  const temp = r.data.data.temporary_password;
  assert.ok(temp && temp.length >= 12);
  assert.equal(r.data.data.user.must_change_password, true);
  assert.equal((await call('POST', '/api/admin/users', { token: admin, body: { name: 'Dobel', email: 'baru@test.id', role: 'user' } })).status, 409);
  assert.equal((await call('POST', '/api/admin/users', { token: admin, body: { name: 'Lemah', email: 'lemah@test.id', role: 'user', password: 'abc' } })).status, 422);

  const userToken = await login('baru@test.id', temp);
  r = await call('GET', '/api/products', { token: userToken });
  assert.equal(r.status, 403);
  assert.equal(r.data.error.code, 'PASSWORD_CHANGE_REQUIRED');
  assert.equal((await call('GET', '/api/auth/me', { token: userToken })).status, 200);
  r = await call('POST', '/api/auth/change-password', { token: userToken, body: { current_password: temp, new_password: 'PasswordKu789', confirm_password: 'PasswordKu789' } });
  assert.equal(r.status, 200);
  assert.equal((await call('GET', '/api/products', { token: userToken })).status, 200);

  r = await call('GET', `/api/admin/users/${uid}`, { token: admin });
  assert.equal(r.data.data.store.name, 'Kantin Baru');
  r = await call('GET', '/api/admin/users?q=kantin&role=user', { token: admin });
  assert.equal(r.data.data.length, 1);

  r = await call('PUT', `/api/admin/users/${uid}`, { token: admin, body: { status: 'disabled' } });
  assert.equal(r.data.data.status, 'disabled');
  assert.equal((await call('GET', '/api/products', { token: userToken })).status, 401, 'sesi harus dicabut saat dinonaktifkan');
  r = await call('POST', '/api/auth/login', { body: { email: 'baru@test.id', password: 'PasswordKu789' } });
  assert.equal(r.status, 403);
  assert.equal(r.data.error.code, 'ACCOUNT_DISABLED');
  await call('PUT', `/api/admin/users/${uid}`, { token: admin, body: { status: 'active' } });

  r = await call('POST', `/api/admin/users/${uid}/reset-password`, { token: admin });
  assert.equal(r.status, 200);
  const newTemp = r.data.data.temporary_password;
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'baru@test.id', password: 'PasswordKu789' } })).status, 401);
  await login('baru@test.id', newTemp);

  const me = (await call('GET', '/api/auth/me', { token: admin })).data.data.user;
  r = await call('PUT', `/api/admin/users/${me.id}`, { token: admin, body: { status: 'disabled' } });
  assert.equal(r.status, 409);
  assert.equal(r.data.error.code, 'CANNOT_MODIFY_SELF');
  r = await call('PUT', `/api/admin/users/${me.id}`, { token: admin, body: { role: 'user' } });
  assert.equal(r.status, 409);
  assert.equal((await call('POST', `/api/admin/users/${me.id}/reset-password`, { token: admin })).status, 409);
  assert.equal((await call('GET', '/api/admin/users/999999', { token: admin })).status, 404);

  r = await call('POST', '/api/admin/users', { token: admin, body: { name: 'Admin Dua', email: 'admin2@test.id', role: 'admin', password: 'AdminDua123' } });
  const admin2Id = r.data.data.user.id;
  r = await call('PUT', `/api/admin/users/${admin2Id}`, { token: admin, body: { role: 'user' } });
  assert.equal(r.status, 200, 'masih ada admin lain, jadi boleh diturunkan');
  r = await call('PUT', `/api/admin/users/${me.id}`, { token: admin, body: { name: 'Admin Utama' } });
  assert.equal(r.status, 200);
});

test('admin: tidak bisa menghilangkan admin aktif terakhir', async () => {
  const adminToken = await login(ADMIN.email, ADMIN.password);
  const r1 = await call('POST', '/api/admin/users', { token: adminToken, body: { name: 'Admin Tiga', email: 'admin3@test.id', role: 'admin', password: 'AdminTiga123' } });
  const a3 = r1.data.data.user.id;
  const t3 = await login('admin3@test.id', 'AdminTiga123');
  await call('POST', '/api/auth/change-password', { token: t3, body: { current_password: 'AdminTiga123', new_password: 'AdminTiga456', confirm_password: 'AdminTiga456' } });
  const mainId = db.prepare(`SELECT id FROM users WHERE email = ?`).get(ADMIN.email).id;
  assert.equal((await call('PUT', `/api/admin/users/${mainId}`, { token: t3, body: { status: 'disabled' } })).status, 200);
  const r = await call('PUT', `/api/admin/users/${a3}`, { token: t3, body: { status: 'disabled' } });
  assert.equal(r.status, 409);
  await call('PUT', `/api/admin/users/${mainId}`, { token: t3, body: { status: 'active' } });
});

test('admin: kategori, produk lintas toko, broadcast, log audit, pengaturan aplikasi', async () => {
  const admin = await login(ADMIN.email, ADMIN.password);
  const user = await registerUser('Target', 'target@test.id');
  const userId = db.prepare('SELECT id FROM users WHERE email = ?').get('target@test.id').id;
  await call('POST', '/api/products', { token: user, body: nasiGoreng() });

  let r = await call('POST', '/api/admin/categories', { token: admin, body: { name: 'Dessert' } });
  assert.equal(r.status, 201);
  const catId = r.data.data.id;
  assert.equal((await call('POST', '/api/admin/categories', { token: admin, body: { name: 'dessert' } })).status, 409);
  assert.ok((await call('GET', '/api/categories', { token: user })).data.data.some((c) => c.name === 'Dessert'));
  r = await call('PUT', `/api/admin/categories/${catId}`, { token: admin, body: { is_active: false } });
  assert.equal(r.data.data.is_active, false);
  assert.ok(!(await call('GET', '/api/categories', { token: user })).data.data.some((c) => c.name === 'Dessert'), 'kategori nonaktif tersembunyi');
  r = await call('POST', '/api/products', { token: user, body: nasiGoreng({ name: 'Puding', category_id: catId }) });
  assert.equal(r.status, 422);

  r = await call('GET', `/api/admin/products?user_id=${userId}`, { token: admin });
  assert.equal(r.data.meta.total, 1);
  assert.equal(r.data.data[0].owner.name, 'Target');
  assert.equal((await call('PUT', `/api/admin/products/${r.data.data[0].id}`, { token: admin, body: nasiGoreng() })).status, 404, 'admin hanya baca');

  r = await call('POST', '/api/admin/notifications/broadcast', { token: admin, body: { title: 'Pemeliharaan Sistem', body: 'Sistem libur minggu ini.', type: 'info' } });
  assert.equal(r.status, 201);
  assert.ok(r.data.data.sent_to >= 1);
  const titles = (await call('GET', '/api/notifications', { token: user })).data.data.map((n) => n.title);
  assert.ok(titles.includes('Pemeliharaan Sistem'));
  r = await call('POST', '/api/admin/notifications/broadcast', { token: admin, body: { title: 'Promo Khusus', body: 'Diskon langganan.', type: 'promo' } });
  assert.equal(r.data.data.sent_to, 0, 'promo hanya untuk yang mengaktifkan notifikasi promo');
  r = await call('POST', '/api/admin/notifications/broadcast', { token: admin, body: { title: 'Pesan Personal', body: 'Halo.', user_id: userId } });
  assert.equal(r.data.data.sent_to, 1);

  r = await call('GET', '/api/admin/audit-logs?action=product.', { token: admin });
  assert.ok(r.data.data.length >= 1);
  assert.ok(r.data.data.every((l) => l.action.startsWith('product.')));
  r = await call('GET', `/api/admin/audit-logs?user_id=${userId}`, { token: admin });
  assert.ok(r.data.data.length >= 2);
  assert.ok((await call('GET', '/api/admin/audit-logs?action=auth.login_failed', { token: admin })).data.data.length >= 1);

  r = await call('GET', '/api/admin/stats', { token: admin });
  assert.ok(r.data.data.users.total >= 3);
  assert.equal(r.data.data.signups.length, 6);
  assert.ok(r.data.data.products_total >= 1);

  r = await call('PUT', '/api/admin/app-settings', { token: admin, body: { registration_open: false, contact_whatsapp: '0811-0000-0000' } });
  assert.equal(r.data.data.registration_open, false);
  assert.equal((await call('GET', '/api/public/config')).data.data.registration_open, false);
  r = await call('POST', '/api/auth/register', { body: { name: 'Terlambat', email: 'telat@test.id', password: 'Rahasia123' } });
  assert.equal(r.status, 403);
  assert.equal(r.data.error.code, 'REGISTRATION_CLOSED');
  assert.equal((await call('GET', '/api/help', { token: user })).data.data.contacts.whatsapp, '0811-0000-0000');
  await call('PUT', '/api/admin/app-settings', { token: admin, body: { registration_open: true } });
});

test('ketahanan: JSON rusak, content-type salah, rute tidak ada, metode salah, path berbahaya', async () => {
  let r = await call('POST', '/api/auth/login', { body: '{bukan json', raw: true });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/auth/login', { body: 'email=a', raw: true, headers: { 'Content-Type': 'text/plain' } });
  assert.equal(r.status, 415);
  assert.equal((await call('GET', '/api/tidak-ada')).status, 404);
  r = await call('DELETE', '/api/auth/login');
  assert.equal(r.status, 405);
  assert.match(r.headers.get('allow'), /POST/);
  r = await call('POST', '/api/auth/login', { body: { email: 'a@b.co' } });
  assert.equal(r.status, 422);
  r = await call('GET', '/../src/config.js');
  assert.equal(r.status, 404);
  r = await call('GET', '/%2e%2e/src/config.js');
  assert.equal(r.status, 404);
  assert.equal((await call('GET', '/css/../../package.json')).status, 404);
  r = await call('GET', '/');
  assert.equal(r.status, 200);
  assert.equal(r.data.data.name, 'WarungKu HPP API');
  r = await call('GET', '/api/health');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('cache-control'), 'no-store');
});
