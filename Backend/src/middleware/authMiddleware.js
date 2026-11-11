'use strict';
const { Session, User } = require('../models');
const { hashToken, parseCookies } = require('../lib/security');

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

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Silakan login terlebih dahulu.' } });
  if (req.sessionToken && req.headers.cookie && !req.headers.authorization && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers['x-requested-with'] !== 'XMLHttpRequest') {
    return res.status(403).json({ error: { code: 'CSRF', message: 'Permintaan ditolak (verifikasi CSRF gagal).' } });
  }
  next();
}
function requireRole(...roles) {
  return (req, res, next) => !req.user ? res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Silakan login.' } })
    : !roles.includes(req.user.role) ? res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Akses tidak diizinkan.' } }) : next();
}
module.exports = { optionalAuth, requireAuth, requireRole };
