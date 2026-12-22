'use strict';
const { RateLimiter } = require('../lib/security');
const { E } = require('../lib/errors');

const loginLimiter = new RateLimiter(30, 15 * 60_000);
const registerLimiter = new RateLimiter(10, 60 * 60_000);
const forgotLimiter = new RateLimiter(5, 15 * 60_000);

const limit = (limiter, message) => (req, res, next) => {
  const r = limiter.consume(req.ip || 'unknown');
  next(r.allowed ? undefined : E.tooMany(message, r.retryAfter));
};

module.exports = { limit, loginLimiter, registerLimiter, forgotLimiter };
