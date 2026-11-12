'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const bcrypt = require('bcryptjs');

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function verifyPassword(password, stored) {
  try {
    // Hash lama dari backend sebelumnya (bcrypt) tetap bisa dipakai login.
    if (/^\$2[aby]\$/.test(String(stored))) return await bcrypt.compare(password, String(stored));
    const [scheme, N, r, p, saltB64, keyB64] = String(stored).split('$');
    if (scheme !== 'scrypt') return false;
    const expected = Buffer.from(keyB64, 'base64');
    const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, {
      N: Number(N), r: Number(r), p: Number(p),
    });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

const needsRehash = (stored) => !String(stored).startsWith('scrypt$');

// Hash tiruan untuk menyamakan waktu respons saat email tidak ditemukan.
let dummyHashPromise = null;
function dummyVerify(password) {
  dummyHashPromise ||= hashPassword('dummy-password-1');
  return dummyHashPromise.then((h) => verifyPassword(password, h));
}

const newToken = () => crypto.randomBytes(32).toString('base64url');
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function randomPassword(length = 12) {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = letters + digits;
  const pick = (set) => set[crypto.randomInt(set.length)];
  const chars = [pick(letters), pick(digits)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Pembatas laju sederhana berbasis jendela waktu, disimpan di memori. */
class RateLimiter {
  constructor(max, windowMs) {
    this.max = max;
    this.windowMs = windowMs;
    this.hits = new Map();
    this.timer = setInterval(() => this.sweep(), Math.max(windowMs, 60_000));
    this.timer.unref();
  }
  sweep() {
    const now = Date.now();
    for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);
  }
  /** Mengembalikan { allowed, retryAfter } dan mencatat satu percobaan. */
  consume(key) {
    const now = Date.now();
    let entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + this.windowMs };
      this.hits.set(key, entry);
    }
    entry.count += 1;
    return {
      allowed: entry.count <= this.max,
      retryAfter: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  reset(key) { this.hits.delete(key); }
  stop() { clearInterval(this.timer); }
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie;
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    try { out[k] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* abaikan cookie rusak */ }
  }
  return out;
}

module.exports = {
  hashPassword, verifyPassword, needsRehash, dummyVerify, newToken, hashToken,
  randomPassword, RateLimiter, parseCookies,
};
