'use strict';
const { E, HttpError } = require('../lib/errors');
const { check, checkPasswordPolicy } = require('../lib/validate');
const { hashPassword, verifyPassword, dummyVerify } = require('../lib/security');
const { audit, notify, getAppSetting, publicUser, toBool } = require('../lib/services');
const { transaction } = require('../db');
const {
  authPending, createSession, sessionCookie, clearCookie, revokeUserSessions,
} = require('../auth');

const registerSchema = {
  name: { type: 'string', required: true, min: 2, max: 80, label: 'Nama' },
  email: { type: 'email', required: true, label: 'Email' },
  password: { type: 'string', required: true, min: 1, max: 128, label: 'Password' },
  phone: { type: 'phone', allowEmpty: true, label: 'No. telepon' },
  store_name: { type: 'string', min: 2, max: 80, label: 'Nama warung' },
};

const loginSchema = {
  email: { type: 'email', required: true, label: 'Email' },
  password: { type: 'string', required: true, min: 1, max: 128, label: 'Password' },
};

const changePasswordSchema = {
  current_password: { type: 'string', required: true, min: 1, max: 128, label: 'Password lama' },
  new_password: { type: 'string', required: true, min: 1, max: 128, label: 'Password baru' },
  confirm_password: { type: 'string', required: true, min: 1, max: 128, label: 'Konfirmasi password' },
};

const isSecure = (ctx) => ctx.config.isProd;

function loadSettings(db, userId) {
  const s = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
  if (!s) return null;
  return {
    notif_orders: toBool(s.notif_orders), notif_hpp: toBool(s.notif_hpp),
    notif_weekly: toBool(s.notif_weekly), notif_promo: toBool(s.notif_promo),
    dark_mode: toBool(s.dark_mode), animations: toBool(s.animations),
    click_sound: toBool(s.click_sound), language: s.language,
  };
}

function loadStore(db, userId) {
  return db.prepare('SELECT id, name, open_time, close_time, address FROM stores WHERE user_id = ?').get(userId) || null;
}

function sessionResponse(ctx, userRow) {
  const { token, expiresAt } = createSession(ctx, userRow.id);
  return {
    status: 200,
    headers: { 'Set-Cookie': sessionCookie(token, expiresAt, isSecure(ctx)) },
    data: { token, expires_at: expiresAt, user: publicUser(userRow) },
  };
}

async function register(ctx) {
  if (getAppSetting(ctx.db, 'registration_open', '1') !== '1') {
    throw E.forbidden('Pendaftaran akun baru sedang ditutup. Hubungi admin.', 'REGISTRATION_CLOSED');
  }
  const body = check(ctx.body, registerSchema);
  checkPasswordPolicy(body.password, 'password');
  if (ctx.db.prepare('SELECT 1 FROM users WHERE email = ?').get(body.email)) {
    throw E.conflict('EMAIL_TAKEN', 'Email sudah terdaftar.');
  }
  const hash = await hashPassword(body.password);
  const userId = transaction(ctx.db, () => {
    const r = ctx.db
      .prepare(`INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,'user')`)
      .run(body.name, body.email, body.phone || '', hash);
    const id = Number(r.lastInsertRowid);
    ctx.db.prepare('INSERT INTO stores (user_id, name) VALUES (?, ?)').run(id, body.store_name || `Warung ${body.name.split(' ')[0]}`);
    ctx.db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(id);
    notify(ctx.db, id, {
      type: 'info', icon: '👋', color: 'orange',
      title: 'Selamat Datang di WarungKu HPP',
      body: 'Mulai dengan menghitung HPP produk pertamamu di menu Hitung HPP.',
    });
    return id;
  });
  const row = ctx.db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  ctx.user = row;
  audit(ctx, 'auth.register', 'user', userId);
  const res = sessionResponse(ctx, row);
  res.status = 201;
  return res;
}

async function login(ctx) {
  const { email, password } = check(ctx.body, loginSchema);
  const { maxAttempts, minutes } = ctx.config.lockout;

  const limit = ctx.app.loginLimiter.consume(`${ctx.ip}|${email}`);
  if (!limit.allowed) {
    throw E.tooMany('Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.', limit.retryAfter);
  }

  const user = ctx.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    await dummyVerify(password);
    audit(ctx, 'auth.login_failed', 'user', null, { email, reason: 'unknown_email' });
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
  }

  if (user.locked_until && Date.parse(user.locked_until) > Date.now()) {
    const secs = Math.ceil((Date.parse(user.locked_until) - Date.now()) / 1000);
    throw E.tooMany(`Akun dikunci sementara karena terlalu banyak percobaan gagal. Coba lagi dalam ${Math.ceil(secs / 60)} menit.`, secs);
  }

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) {
    const attempts = user.failed_attempts + 1;
    if (attempts >= maxAttempts) {
      ctx.db.prepare('UPDATE users SET failed_attempts = 0, locked_until = ? WHERE id = ?')
        .run(new Date(Date.now() + minutes * 60_000).toISOString(), user.id);
    } else {
      ctx.db.prepare('UPDATE users SET failed_attempts = ? WHERE id = ?').run(attempts, user.id);
    }
    audit(ctx, 'auth.login_failed', 'user', user.id, { reason: 'wrong_password', attempts }, user);
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
  }

  if (user.status !== 'active') {
    throw E.forbidden('Akun Anda dinonaktifkan. Hubungi admin.', 'ACCOUNT_DISABLED');
  }

  ctx.app.loginLimiter.reset(`${ctx.ip}|${email}`);
  ctx.db.prepare(`UPDATE users SET failed_attempts = 0, locked_until = NULL,
                  last_login_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`).run(user.id);
  const fresh = ctx.db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  ctx.user = fresh;
  audit(ctx, 'auth.login', 'user', user.id);
  return sessionResponse(ctx, fresh);
}

function logout(ctx) {
  ctx.db.prepare(`UPDATE sessions SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`).run(ctx.sessionId);
  audit(ctx, 'auth.logout', 'user', ctx.user.id);
  return { status: 200, headers: { 'Set-Cookie': clearCookie(isSecure(ctx)) }, data: { logged_out: true } };
}

function me(ctx) {
  const unread = ctx.db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0').get(ctx.user.id).n;
  return {
    data: {
      user: publicUser(ctx.user),
      store: ctx.user.role === 'user' ? loadStore(ctx.db, ctx.user.id) : null,
      settings: loadSettings(ctx.db, ctx.user.id),
      unread_notifications: unread,
    },
  };
}

async function changePassword(ctx) {
  const body = check(ctx.body, changePasswordSchema);
  if (body.new_password !== body.confirm_password) {
    throw E.validation({ confirm_password: 'Konfirmasi password tidak sama.' });
  }
  checkPasswordPolicy(body.new_password);
  const ok = await verifyPassword(body.current_password, ctx.user.password_hash);
  if (!ok) throw E.validation({ current_password: 'Password lama salah.' });
  if (body.current_password === body.new_password) {
    throw E.validation({ new_password: 'Password baru harus berbeda dari password lama.' });
  }
  const hash = await hashPassword(body.new_password);
  ctx.db.prepare(`UPDATE users SET password_hash = ?, must_change_password = 0,
                  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`).run(hash, ctx.user.id);
  revokeUserSessions(ctx.db, ctx.user.id, ctx.sessionId);
  audit(ctx, 'auth.change_password', 'user', ctx.user.id);
  return { data: { changed: true } };
}

function register_(router) {
  router.get('/api/health', [], () => ({ data: { status: 'ok', time: new Date().toISOString() } }));
  router.get('/api/public/config', [], (ctx) => ({
    data: {
      app_name: 'WarungKu HPP',
      registration_open: getAppSetting(ctx.db, 'registration_open', '1') === '1',
    },
  }));
  router.post('/api/auth/register', [], register);
  router.post('/api/auth/login', [], login);
  router.post('/api/auth/logout', [authPending], logout);
  router.get('/api/auth/me', [authPending], me);
  router.post('/api/auth/change-password', [authPending], changePassword);
}

module.exports = { register: register_, loadSettings, loadStore };
