'use strict';
const { Session, User } = require('../models');
const { hashToken, parseCookies } = require('../lib/security');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const fail = (res, status, code, message) => res.status(status).json({ error: { code, message } });

async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const bearer = /^Bearer\s+/i.test(header) ? header.replace(/^Bearer\s+/i, '').trim() : null;
    const cookie = parseCookies(req).sid || null;
    const token = bearer || cookie;
    if (!token) { req.user = null; return next(); }
    const session = await Session.findOne({
      where: { token_hash: hashToken(token), revoked_at: null },
      include: [{ model: User }],
    });
    if (!session || !session.User || session.User.status !== 'active' || new Date(session.expires_at) <= new Date()) {
      req.user = null;
      return next();
    }
    req.user = session.User;
    req.session = session;
    req.sessionToken = token;
    next();
  } catch (error) { next(error); }
}

/** Sesi berbasis cookie wajib mengirim X-Requested-With pada metode yang mengubah data. */
const csrfBlocked = (req) => Boolean(
  req.sessionToken && req.headers.cookie && !req.headers.authorization
  && !SAFE_METHODS.has(req.method) && req.headers['x-requested-with'] !== 'XMLHttpRequest',
);

function requireAuth(req, res, next) {
  if (!req.user) return fail(res, 401, 'UNAUTHORIZED', 'Silakan login terlebih dahulu.');
  if (csrfBlocked(req)) return fail(res, 403, 'CSRF', 'Permintaan ditolak (verifikasi CSRF gagal).');
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return fail(res, 401, 'UNAUTHORIZED', 'Silakan login terlebih dahulu.');
    if (!roles.includes(req.user.role)) return fail(res, 403, 'FORBIDDEN', 'Akses tidak diizinkan.');
    if (csrfBlocked(req)) return fail(res, 403, 'CSRF', 'Permintaan ditolak (verifikasi CSRF gagal).');
    next();
  };
}

module.exports = { optionalAuth, requireAuth, requireRole };
