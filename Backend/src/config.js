'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

const toInt = (v, d) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : d;
};

function loadConfig(overrides = {}) {
  loadEnvFile(path.join(ROOT, '.env'));
  const e = process.env;
  const env = e.NODE_ENV || 'development';
  return {
    root: ROOT,
    env,
    isProd: env === 'production',
    port: toInt(e.PORT, 3000),
    host: e.HOST || '0.0.0.0',
    dbPath: path.resolve(ROOT, e.DB_PATH || './data/hpp.db'),
    sessionTtlHours: toInt(e.SESSION_TTL_HOURS, 168),
    tzOffsetHours: toInt(e.TZ_OFFSET_HOURS, 7),
    trustProxy: e.TRUST_PROXY === '1',
    corsOrigins: (e.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean),
    maxBodyBytes: 1024 * 1024,
    lockout: { maxAttempts: 5, minutes: 15 },
    rateLimit: {
      apiPerMinute: toInt(e.RATE_API_PER_MINUTE, 300),
      loginPerWindow: toInt(e.RATE_LOGIN_PER_WINDOW, 10),
      loginWindowMinutes: 15,
    },
    admin: {
      name: e.ADMIN_NAME || 'Administrator',
      email: (e.ADMIN_EMAIL || 'admin@warungku.id').toLowerCase(),
      password: e.ADMIN_PASSWORD || '',
    },
    quiet: false,
    ...overrides,
  };
}

module.exports = { loadConfig };
