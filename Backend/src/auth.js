'use strict';
const { E } = require('./lib/errors');
const { hashToken, newToken, parseCookies } = require('./lib/security');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const COOKIE_NAME = 'sid';

function extractToken(req) {
  const header = req.headers.authorization;
  if (header && /^Bearer\s+/i.test(header)) return { token: header.replace(/^Bearer\s+/i, '').trim(), viaCookie: false };
  const cookie = parseCookies(req)[COOKIE_NAME];
  return { token: cookie || null, viaCookie: Boolean(cookie) };
}

function authenticate(ctx, { allowPending }) {
  const { token, viaCookie } = extractToken(ctx.req);
  if (!token) throw E.unauthorized();

  // Perlindungan CSRF untuk sesi berbasis cookie: permintaan yang mengubah data
  // wajib membawa header kustom yang tidak bisa dikirim lintas situs tanpa preflight CORS.
  if (viaCookie && !SAFE_METHODS.has(ctx.req.method) && ctx.req.headers['x-requested-with'] !== 'XMLHttpRequest') {
    throw E.forbidden('Permintaan ditolak (verifikasi CSRF gagal).', 'CSRF');
  }

  const row = ctx.db
    .prepare(`SELECT s.id AS session_id, s.expires_at AS session_expires, u.*
              FROM sessions s JOIN users u ON u.id = s.user_id
              WHERE s.token_hash = ? AND s.revoked_at IS NULL`)
    .get(hashToken(token));

  if (!row || row.status !== 'active' || Date.parse(row.session_expires) <= Date.now()) throw E.unauthorized();
  if (row.must_change_password && !allowPending) {
    throw E.forbidden('Anda harus mengganti password sementara terlebih dahulu.', 'PASSWORD_CHANGE_REQUIRED');
  }
  ctx.user = row;
  ctx.sessionId = row.session_id;
  ctx.token = token;
}

const auth = (ctx) => authenticate(ctx, { allowPending: false });
const authPending = (ctx) => authenticate(ctx, { allowPending: true });

const requireRole = (role) => (ctx) => {
  if (ctx.user.role !== role) {
    throw E.forbidden(role === 'admin'
      ? 'Fitur ini hanya tersedia untuk Admin.'
      : 'Fitur ini hanya tersedia untuk akun pemilik warung (User).');
  }
};

const USER = [auth, requireRole('user')];
const ADMIN = [auth, requireRole('admin')];
const ANY = [auth];

function createSession(ctx, userId) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + ctx.config.sessionTtlHours * 3600_000).toISOString();
  ctx.db
    .prepare('INSERT INTO sessions (user_id, token_hash, expires_at, ip, user_agent) VALUES (?,?,?,?,?)')
    .run(userId, hashToken(token), expiresAt, ctx.ip || null, String(ctx.req.headers['user-agent'] || '').slice(0, 255));
  return { token, expiresAt };
}

function sessionCookie(token, expiresAt, secure) {
  const parts = [`${COOKIE_NAME}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Expires=${new Date(expiresAt).toUTCString()}`];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function clearCookie(secure) {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure ? '; Secure' : ''}`;
}

function revokeUserSessions(db, userId, exceptSessionId = null) {
  db.prepare(`UPDATE sessions SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
              WHERE user_id = ? AND revoked_at IS NULL AND id != ?`).run(userId, exceptSessionId ?? -1);
}

module.exports = {
  auth, authPending, requireRole, USER, ADMIN, ANY,
  createSession, sessionCookie, clearCookie, revokeUserSessions,
};
