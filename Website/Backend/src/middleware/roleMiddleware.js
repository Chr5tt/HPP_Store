'use strict';
const { csrfBlocked, fail } = require('./authMiddleware');

/** Izinkan hanya role tertentu. Sesi cookie tetap melewati pengecekan CSRF. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return fail(res, 401, 'UNAUTHORIZED', 'Silakan login terlebih dahulu.');
    if (!roles.includes(req.user.role)) return fail(res, 403, 'FORBIDDEN', 'Akses tidak diizinkan.');
    if (csrfBlocked(req)) return fail(res, 403, 'CSRF', 'Permintaan ditolak (verifikasi CSRF gagal).');
    next();
  };
}

module.exports = { requireRole };
