'use strict';
const { E } = require('../lib/errors');
const { check, checkPasswordPolicy, pageParams, likePattern } = require('../lib/validate');
const { hashPassword, randomPassword } = require('../lib/security');
const { audit, notify, getAppSetting, setAppSetting, publicUser, toBool } = require('../lib/services');
const T = require('../lib/time');
const { transaction } = require('../db');
const { ADMIN, revokeUserSessions } = require('../auth');
const { formatProduct } = require('./products');
const { loadSettings, loadStore } = require('./auth');

const NOW_SQL = `strftime('%Y-%m-%dT%H:%M:%fZ','now')`;

const createUserSchema = {
  name: { type: 'string', required: true, min: 2, max: 80, label: 'Nama' },
  email: { type: 'email', required: true, label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, label: 'No. telepon' },
  role: { type: 'enum', values: ['admin', 'user'], required: true, label: 'Peran' },
  password: { type: 'string', min: 1, max: 128, label: 'Password' },
  store_name: { type: 'string', min: 2, max: 80, label: 'Nama warung' },
};

const updateUserSchema = {
  name: { type: 'string', min: 2, max: 80, label: 'Nama' },
  email: { type: 'email', label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, label: 'No. telepon' },
  role: { type: 'enum', values: ['admin', 'user'], label: 'Peran' },
  status: { type: 'enum', values: ['active', 'disabled'], label: 'Status' },
};

const categorySchema = {
  name: { type: 'string', required: true, min: 2, max: 40, label: 'Nama kategori' },
  is_active: { type: 'bool', label: 'Status aktif' },
  sort_order: { type: 'int', min: 0, max: 1000, label: 'Urutan' },
};

const broadcastSchema = {
  title: { type: 'string', required: true, min: 2, max: 100, label: 'Judul' },
  body: { type: 'string', required: true, min: 2, max: 500, label: 'Isi pesan' },
  type: { type: 'enum', values: ['info', 'warning', 'success', 'tips', 'promo'], label: 'Jenis' },
  user_id: { type: 'int', min: 1, label: 'Penerima' },
};

const appSettingsSchema = {
  registration_open: { type: 'bool', label: 'Pendaftaran' },
  contact_whatsapp: { type: 'string', allowEmpty: true, max: 40, label: 'WhatsApp' },
  contact_email: { type: 'string', allowEmpty: true, max: 120, label: 'Email bantuan' },
  contact_instagram: { type: 'string', allowEmpty: true, max: 60, label: 'Instagram' },
  contact_website: { type: 'string', allowEmpty: true, max: 120, label: 'Website' },
};

const BROADCAST_STYLE = {
  info: { icon: '📢', color: 'orange' },
  warning: { icon: '⚠️', color: 'red' },
  success: { icon: '✅', color: 'green' },
  tips: { icon: '💡', color: 'yellow' },
  promo: { icon: '🎁', color: 'blue' },
};

const paged = (page, limit, total) => ({ page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });

/* ---------- Ringkasan ---------- */
function stats(ctx) {
  const tz = ctx.config.tzOffsetHours;
  const u = ctx.db.prepare(`SELECT COUNT(*) AS total,
      SUM(status = 'active') AS active, SUM(status = 'disabled') AS disabled,
      SUM(role = 'admin') AS admins, SUM(role = 'user') AS regular,
      SUM(created_at >= ?) AS new_30d FROM users`).get(new Date(Date.now() - 30 * 86400_000).toISOString());

  const key = T.currentMonthKey(tz);
  const from = T.monthStartIso(key, tz);
  const to = T.monthStartIso(T.nextMonthKey(key), tz);
  const sales = ctx.db.prepare(`SELECT COALESCE(SUM(quantity),0) AS units, COALESCE(SUM(quantity*unit_hpp),0) AS hpp,
      COALESCE(SUM(quantity*unit_price),0) AS revenue FROM sales WHERE sold_at >= ? AND sold_at < ?`).get(from, to);
  const products = ctx.db.prepare('SELECT COUNT(*) AS n FROM products WHERE deleted_at IS NULL').get().n;

  const months = T.lastMonths(tz, 6);
  const signups = ctx.db.prepare(`SELECT strftime('%Y-%m', datetime(created_at, ?)) AS ym, COUNT(*) AS n
      FROM users WHERE role = 'user' AND created_at >= ? GROUP BY ym`).all(T.sqlOffset(tz), T.monthStartIso(months[0].key, tz));
  const sMap = new Map(signups.map((r) => [r.ym, r.n]));

  const topStores = ctx.db.prepare(`SELECT u.id AS user_id, COALESCE(st.name, u.name) AS store_name, u.name AS owner,
      SUM(s.quantity) AS units, SUM(s.quantity * s.unit_price) AS revenue
      FROM sales s JOIN users u ON u.id = s.user_id LEFT JOIN stores st ON st.user_id = u.id
      WHERE s.sold_at >= ? AND s.sold_at < ? GROUP BY u.id ORDER BY units DESC LIMIT 5`).all(from, to);

  const recent = ctx.db.prepare('SELECT id, actor_email, action, entity, entity_id, created_at FROM audit_logs ORDER BY id DESC LIMIT 8').all();

  return {
    data: {
      users: {
        total: u.total, active: u.active || 0, disabled: u.disabled || 0, admins: u.admins || 0,
        regular: u.regular || 0, new_30d: u.new_30d || 0,
      },
      products_total: products,
      sales_month: { units: sales.units, total_hpp: sales.hpp, revenue: sales.revenue },
      signups: months.map((m) => ({ month: m.key, label: m.label, count: sMap.get(m.key) || 0 })),
      top_stores: topStores,
      recent_activity: recent,
    },
  };
}

/* ---------- Pengguna ---------- */
function listUsers(ctx) {
  const { page, limit, offset } = pageParams(ctx.query, { defaultLimit: 20, maxLimit: 100 });
  const where = ['1=1'];
  const params = [];
  if (ctx.query.q) {
    where.push(`(u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\' OR st.name LIKE ? ESCAPE '\\')`);
    const like = likePattern(ctx.query.q.slice(0, 80));
    params.push(like, like, like);
  }
  if (ctx.query.role) {
    if (!['admin', 'user'].includes(ctx.query.role)) throw E.badRequest('role tidak valid.');
    where.push('u.role = ?');
    params.push(ctx.query.role);
  }
  if (ctx.query.status) {
    if (!['active', 'disabled'].includes(ctx.query.status)) throw E.badRequest('status tidak valid.');
    where.push('u.status = ?');
    params.push(ctx.query.status);
  }
  const base = `FROM users u LEFT JOIN stores st ON st.user_id = u.id WHERE ${where.join(' AND ')}`;
  const total = ctx.db.prepare(`SELECT COUNT(*) AS n ${base}`).get(...params).n;
  const rows = ctx.db.prepare(`SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.last_login_at, u.created_at,
      st.name AS store_name,
      (SELECT COUNT(*) FROM products p WHERE p.user_id = u.id AND p.deleted_at IS NULL) AS products_count
      ${base} ORDER BY u.id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  return { data: rows, meta: paged(page, limit, total) };
}

function findUser(ctx, id) {
  const row = ctx.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!row) throw E.notFound('Pengguna tidak ditemukan.');
  return row;
}

function userDetail(ctx) {
  const row = findUser(ctx, Number(ctx.params.id));
  const tz = ctx.config.tzOffsetHours;
  const key = T.currentMonthKey(tz);
  const month = ctx.db.prepare(`SELECT COALESCE(SUM(quantity),0) AS units, COALESCE(SUM(quantity*unit_price),0) AS revenue
      FROM sales WHERE user_id = ? AND sold_at >= ? AND sold_at < ?`).get(row.id, T.monthStartIso(key, tz), T.monthStartIso(T.nextMonthKey(key), tz));
  return {
    data: {
      ...publicUser(row),
      locked_until: row.locked_until && Date.parse(row.locked_until) > Date.now() ? row.locked_until : null,
      store: loadStore(ctx.db, row.id),
      settings: loadSettings(ctx.db, row.id),
      products_count: ctx.db.prepare('SELECT COUNT(*) AS n FROM products WHERE user_id = ? AND deleted_at IS NULL').get(row.id).n,
      active_sessions: ctx.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?').get(row.id, new Date().toISOString()).n,
      sales_month: month,
      recent_activity: ctx.db.prepare('SELECT id, action, entity, entity_id, ip, created_at FROM audit_logs WHERE user_id = ? ORDER BY id DESC LIMIT 10').all(row.id),
    },
  };
}

async function createUser(ctx) {
  const body = check(ctx.body, createUserSchema);
  if (body.password) checkPasswordPolicy(body.password, 'password');
  if (ctx.db.prepare('SELECT 1 FROM users WHERE email = ?').get(body.email)) {
    throw E.conflict('EMAIL_TAKEN', 'Email sudah terdaftar.');
  }
  const generated = !body.password;
  const password = body.password || randomPassword(12);
  const hash = await hashPassword(password);

  const id = transaction(ctx.db, () => {
    const r = ctx.db.prepare(`INSERT INTO users (name, email, phone, password_hash, role, must_change_password)
                              VALUES (?,?,?,?,?,1)`).run(body.name, body.email, body.phone || '', hash, body.role);
    const uid = Number(r.lastInsertRowid);
    ctx.db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(uid);
    if (body.role === 'user') {
      ctx.db.prepare('INSERT INTO stores (user_id, name) VALUES (?, ?)').run(uid, body.store_name || `Warung ${body.name.split(' ')[0]}`);
      notify(ctx.db, uid, {
        type: 'info', icon: '👋', color: 'orange', title: 'Selamat Datang di WarungKu HPP',
        body: 'Akunmu dibuat oleh admin. Ganti password sementara lalu mulai hitung HPP produkmu.',
      });
    }
    audit(ctx, 'admin.user_create', 'user', uid, { email: body.email, role: body.role });
    return uid;
  });
  const row = findUser(ctx, id);
  return { status: 201, data: { user: publicUser(row), temporary_password: generated ? password : null } };
}

function activeAdminsExcluding(ctx, userId) {
  return ctx.db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active' AND id != ?`).get(userId).n;
}

function updateUser(ctx) {
  const id = Number(ctx.params.id);
  const target = findUser(ctx, id);
  const v = check(ctx.body, updateUserSchema, { partial: true });
  if (!Object.keys(v).length) throw E.badRequest('Tidak ada data yang diubah.');

  const roleChanged = v.role !== undefined && v.role !== target.role;
  const statusChanged = v.status !== undefined && v.status !== target.status;

  if (id === ctx.user.id && ((roleChanged) || (v.status && v.status !== 'active'))) {
    throw E.conflict('CANNOT_MODIFY_SELF', 'Anda tidak bisa mengubah peran atau menonaktifkan akun sendiri.');
  }
  const losesAdmin = target.role === 'admin' && target.status === 'active' &&
    ((v.role && v.role !== 'admin') || (v.status && v.status !== 'active'));
  if (losesAdmin && activeAdminsExcluding(ctx, id) === 0) {
    throw E.conflict('LAST_ADMIN', 'Minimal harus ada satu Admin aktif.');
  }
  if (v.email && ctx.db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(v.email, id)) {
    throw E.conflict('EMAIL_TAKEN', 'Email sudah dipakai akun lain.');
  }

  transaction(ctx.db, () => {
    const cols = Object.keys(v);
    ctx.db.prepare(`UPDATE users SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ${NOW_SQL} WHERE id = ?`)
      .run(...cols.map((c) => v[c]), id);
    if (roleChanged && v.role === 'user' && !loadStore(ctx.db, id)) {
      ctx.db.prepare('INSERT INTO stores (user_id, name) VALUES (?, ?)').run(id, `Warung ${target.name.split(' ')[0]}`);
    }
    if (roleChanged || (statusChanged && v.status === 'disabled')) revokeUserSessions(ctx.db, id);
    audit(ctx, 'admin.user_update', 'user', id, v);
  });
  return { data: publicUser(findUser(ctx, id)) };
}

async function resetPassword(ctx) {
  const id = Number(ctx.params.id);
  findUser(ctx, id);
  if (id === ctx.user.id) throw E.conflict('CANNOT_MODIFY_SELF', 'Gunakan menu Keamanan untuk mengganti password Anda sendiri.');
  const temp = randomPassword(12);
  const hash = await hashPassword(temp);
  transaction(ctx.db, () => {
    ctx.db.prepare(`UPDATE users SET password_hash = ?, must_change_password = 1, failed_attempts = 0,
                    locked_until = NULL, updated_at = ${NOW_SQL} WHERE id = ?`).run(hash, id);
    revokeUserSessions(ctx.db, id);
    audit(ctx, 'admin.password_reset', 'user', id);
  });
  return { data: { temporary_password: temp } };
}

/* ---------- Produk semua toko (hanya baca) ---------- */
function listAllProducts(ctx) {
  const { page, limit, offset } = pageParams(ctx.query, { defaultLimit: 20, maxLimit: 100 });
  const where = ['p.deleted_at IS NULL'];
  const params = [];
  if (ctx.query.user_id) {
    const uid = parseInt(ctx.query.user_id, 10);
    if (!Number.isInteger(uid)) throw E.badRequest('user_id tidak valid.');
    where.push('p.user_id = ?');
    params.push(uid);
  }
  if (ctx.query.category_id) {
    const cid = parseInt(ctx.query.category_id, 10);
    if (!Number.isInteger(cid)) throw E.badRequest('category_id tidak valid.');
    where.push('p.category_id = ?');
    params.push(cid);
  }
  if (ctx.query.q) {
    where.push(`p.name LIKE ? ESCAPE '\\'`);
    params.push(likePattern(ctx.query.q.slice(0, 80)));
  }
  const total = ctx.db.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = ctx.db.prepare(`SELECT p.*, c.name AS category_name, ou.name AS owner_name, st.name AS store_name,
      (SELECT COALESCE(SUM(s.quantity), 0) FROM sales s WHERE s.product_id = p.id) AS units_sold
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      JOIN users ou ON ou.id = p.user_id
      LEFT JOIN stores st ON st.user_id = p.user_id
      WHERE ${where.join(' AND ')} ORDER BY p.id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  return {
    data: rows.map((r) => ({ ...formatProduct(r), owner: { id: r.user_id, name: r.owner_name, store_name: r.store_name } })),
    meta: paged(page, limit, total),
  };
}

/* ---------- Kategori ---------- */
const listCategories = (ctx) => ({
  data: ctx.db.prepare(`SELECT c.id, c.name, c.is_active, c.sort_order,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.deleted_at IS NULL) AS products_count
      FROM categories c ORDER BY c.sort_order, c.name`).all().map((c) => ({ ...c, is_active: toBool(c.is_active) })),
});

function createCategory(ctx) {
  const v = check(ctx.body, categorySchema);
  if (ctx.db.prepare('SELECT 1 FROM categories WHERE name = ?').get(v.name)) throw E.conflict('CATEGORY_EXISTS', 'Kategori sudah ada.');
  const max = ctx.db.prepare('SELECT COALESCE(MAX(sort_order),0) AS m FROM categories').get().m;
  const r = ctx.db.prepare('INSERT INTO categories (name, is_active, sort_order) VALUES (?,?,?)')
    .run(v.name, v.is_active === false ? 0 : 1, v.sort_order ?? max + 1);
  const id = Number(r.lastInsertRowid);
  audit(ctx, 'admin.category_create', 'category', id, { name: v.name });
  return { status: 201, data: { id, name: v.name, is_active: v.is_active !== false, sort_order: v.sort_order ?? max + 1 } };
}

function updateCategory(ctx) {
  const id = Number(ctx.params.id);
  const cat = ctx.db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!cat) throw E.notFound('Kategori tidak ditemukan.');
  const v = check(ctx.body, categorySchema, { partial: true });
  if (!Object.keys(v).length) throw E.badRequest('Tidak ada data yang diubah.');
  if (v.name && ctx.db.prepare('SELECT 1 FROM categories WHERE name = ? AND id != ?').get(v.name, id)) {
    throw E.conflict('CATEGORY_EXISTS', 'Kategori sudah ada.');
  }
  const cols = Object.keys(v);
  ctx.db.prepare(`UPDATE categories SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .run(...cols.map((c) => (typeof v[c] === 'boolean' ? Number(v[c]) : v[c])), id);
  audit(ctx, 'admin.category_update', 'category', id, v);
  const row = ctx.db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  return { data: { id: row.id, name: row.name, is_active: toBool(row.is_active), sort_order: row.sort_order } };
}

/* ---------- Broadcast ---------- */
function broadcast(ctx) {
  const v = check(ctx.body, broadcastSchema);
  const type = v.type || 'info';
  const style = BROADCAST_STYLE[type];
  let recipients;
  if (v.user_id) {
    const u = ctx.db.prepare(`SELECT id FROM users WHERE id = ? AND role = 'user' AND status = 'active'`).get(v.user_id);
    if (!u) throw E.notFound('Penerima tidak ditemukan atau tidak aktif.');
    recipients = [u];
  } else {
    recipients = ctx.db.prepare(`SELECT u.id FROM users u JOIN user_settings s ON s.user_id = u.id
        WHERE u.role = 'user' AND u.status = 'active' ${type === 'promo' ? 'AND s.notif_promo = 1' : ''}`).all();
  }
  transaction(ctx.db, () => {
    for (const r of recipients) notify(ctx.db, r.id, { type, icon: style.icon, color: style.color, title: v.title, body: v.body });
    audit(ctx, 'admin.broadcast', 'notification', null, { title: v.title, type, recipients: recipients.length, target: v.user_id || 'all' });
  });
  return { status: 201, data: { sent_to: recipients.length } };
}

/* ---------- Audit log ---------- */
function auditLogs(ctx) {
  const { page, limit, offset } = pageParams(ctx.query, { defaultLimit: 30, maxLimit: 200 });
  const where = ['1=1'];
  const params = [];
  if (ctx.query.action) {
    where.push(`action LIKE ? ESCAPE '\\'`);
    params.push(`${String(ctx.query.action).replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  }
  if (ctx.query.user_id) {
    const uid = parseInt(ctx.query.user_id, 10);
    if (!Number.isInteger(uid)) throw E.badRequest('user_id tidak valid.');
    where.push('user_id = ?');
    params.push(uid);
  }
  if (ctx.query.q) {
    where.push(`actor_email LIKE ? ESCAPE '\\'`);
    params.push(likePattern(ctx.query.q.slice(0, 80)));
  }
  for (const [qk, op] of [['from', '>='], ['to', '<=']]) {
    if (ctx.query[qk]) {
      const t = Date.parse(ctx.query[qk]);
      if (Number.isNaN(t)) throw E.badRequest(`${qk} bukan tanggal yang valid.`);
      where.push(`created_at ${op} ?`);
      params.push(new Date(t).toISOString());
    }
  }
  const total = ctx.db.prepare(`SELECT COUNT(*) AS n FROM audit_logs WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = ctx.db.prepare(`SELECT id, user_id, actor_email, action, entity, entity_id, ip, meta, created_at
      FROM audit_logs WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  return {
    data: rows.map((r) => ({ ...r, meta: r.meta ? JSON.parse(r.meta) : null })),
    meta: paged(page, limit, total),
  };
}

/* ---------- Pengaturan aplikasi ---------- */
function readAppSettings(ctx) {
  return {
    registration_open: getAppSetting(ctx.db, 'registration_open', '1') === '1',
    contact_whatsapp: getAppSetting(ctx.db, 'contact_whatsapp'),
    contact_email: getAppSetting(ctx.db, 'contact_email'),
    contact_instagram: getAppSetting(ctx.db, 'contact_instagram'),
    contact_website: getAppSetting(ctx.db, 'contact_website'),
  };
}

function putAppSettings(ctx) {
  const v = check(ctx.body, appSettingsSchema, { partial: true });
  if (!Object.keys(v).length) throw E.badRequest('Tidak ada data yang diubah.');
  for (const [k, val] of Object.entries(v)) setAppSetting(ctx.db, k, typeof val === 'boolean' ? (val ? '1' : '0') : val);
  audit(ctx, 'admin.app_settings_update', 'app_settings', null, v);
  return { data: readAppSettings(ctx) };
}

function register(router) {
  router.get('/api/admin/stats', ADMIN, stats);
  router.get('/api/admin/users', ADMIN, listUsers);
  router.post('/api/admin/users', ADMIN, createUser);
  router.get('/api/admin/users/:id', ADMIN, userDetail);
  router.put('/api/admin/users/:id', ADMIN, updateUser);
  router.post('/api/admin/users/:id/reset-password', ADMIN, resetPassword);
  router.get('/api/admin/products', ADMIN, listAllProducts);
  router.get('/api/admin/categories', ADMIN, listCategories);
  router.post('/api/admin/categories', ADMIN, createCategory);
  router.put('/api/admin/categories/:id', ADMIN, updateCategory);
  router.post('/api/admin/notifications/broadcast', ADMIN, broadcast);
  router.get('/api/admin/audit-logs', ADMIN, auditLogs);
  router.get('/api/admin/app-settings', ADMIN, (ctx) => ({ data: readAppSettings(ctx) }));
  router.put('/api/admin/app-settings', ADMIN, putAppSettings);
}

module.exports = { register };
