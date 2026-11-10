'use strict';
const crypto = require('node:crypto');
const http = require('node:http');

const { HttpError, E } = require('./lib/errors');
const { Router } = require('./lib/router');
const { RateLimiter } = require('./lib/security');

function buildRouter() {
  const router = new Router();
  require('./routes/auth').register(router);
  require('./routes/account').register(router);
  require('./routes/products').register(router);
  require('./routes/reports').register(router);
  require('./routes/admin').register(router);
  return router;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cache-Control', 'no-store');
}

function clientIp(req, trustProxy) {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    if (xff) return String(xff).split(',')[0].trim();
  }
  return (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

function applyCors(req, res, config) {
  const origin = req.headers.origin;
  if (!origin || !config.corsOrigins.length) return false;
  if (!config.corsOrigins.includes('*') && !config.corsOrigins.includes(origin)) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '600');
  return true;
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const hasBody = Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding'];
    if (!hasBody) return resolve({});
    const type = String(req.headers['content-type'] || '');
    if (!type.toLowerCase().startsWith('application/json')) {
      req.resume();
      return reject(new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type harus application/json.'));
    }
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Ukuran data terlalu besar.'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(E.badRequest('Isi permintaan bukan JSON yang valid.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...headers,
  });
  res.end(body);
}

function sendResult(res, result) {
  if (result === undefined || result === null) {
    res.writeHead(204);
    return res.end();
  }
  if (result.raw) {
    res.writeHead(result.status || 200, { 'Content-Length': result.raw.length, ...result.headers });
    return res.end(result.raw);
  }
  const payload = { data: result.data };
  if (result.meta) payload.meta = result.meta;
  return sendJson(res, result.status || 200, payload, result.headers || {});
}

function mapError(err) {
  if (err instanceof HttpError) return err;
  const msg = String((err && err.message) || '');
  if (/UNIQUE constraint failed/i.test(msg)) {
    return new HttpError(409, 'CONFLICT', 'Data dengan nilai tersebut sudah ada.');
  }
  if (/FOREIGN KEY constraint failed/i.test(msg)) {
    return new HttpError(409, 'CONFLICT', 'Data terkait tidak ditemukan atau masih dipakai.');
  }
  if (/CHECK constraint failed/i.test(msg)) {
    return new HttpError(422, 'VALIDATION_ERROR', 'Data yang dikirim tidak memenuhi aturan.');
  }
  return null;
}

function sendError(res, err, reqId, log) {
  const mapped = mapError(err);
  if (res.headersSent) return res.end();
  if (!mapped) {
    log('error', { reqId, message: err && err.message, stack: err && err.stack });
    return sendJson(res, 500, { error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.', request_id: reqId } });
  }
  const headers = mapped.retryAfter ? { 'Retry-After': String(mapped.retryAfter) } : {};
  return sendJson(res, mapped.status, {
    error: { code: mapped.code, message: mapped.message, ...(mapped.details ? { details: mapped.details } : {}) },
  }, headers);
}

function rootInfo(req, res) {
  if (req.method === 'GET' && new URL(req.url, 'http://x').pathname === '/') {
    return sendJson(res, 200, {
      data: { name: 'WarungKu HPP API', version: '1.0.0', health: '/api/health', docs: 'Lihat README.md dan api.http' },
    });
  }
  throw E.notFound('Alamat tidak ditemukan.');
}

function createApp({ db, config }) {
  const router = buildRouter();
  const apiLimiter = new RateLimiter(config.rateLimit.apiPerMinute, 60_000);
  const loginLimiter = new RateLimiter(config.rateLimit.loginPerWindow, config.rateLimit.loginWindowMinutes * 60_000);

  const log = (level, data) => {
    if (config.quiet && level !== 'error') return;
    process.stdout.write(`${JSON.stringify({ t: new Date().toISOString(), level, ...data })}\n`);
  };

  const app = { db, config, router, loginLimiter, log };

  async function handleApi(req, res, url, ip, reqId) {
    const { route, params, allowed } = router.match(req.method, url.pathname);
    if (!route) {
      if (allowed && allowed.length) {
        res.setHeader('Allow', allowed.join(', '));
        throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Metode tidak diizinkan untuk alamat ini.');
      }
      throw E.notFound('Alamat API tidak ditemukan.');
    }

    const rl = apiLimiter.consume(ip);
    if (!rl.allowed) throw E.tooMany('Terlalu banyak permintaan. Coba lagi sebentar lagi.', rl.retryAfter);

    const ctx = {
      app, db, config, req, res, params, ip, reqId, route,
      query: Object.fromEntries(url.searchParams),
      body: {},
      user: null,
    };
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) ctx.body = await readBody(req, config.maxBodyBytes);
    for (const guard of route.guards) await guard(ctx);
    const result = await route.handler(ctx);
    sendResult(res, result);
  }

  async function handle(req, res) {
    const started = process.hrtime.bigint();
    const reqId = crypto.randomUUID().slice(0, 8);
    const ip = clientIp(req, config.trustProxy);
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch {
      res.writeHead(400);
      return res.end();
    }
    const isApi = url.pathname.startsWith('/api/');
    setSecurityHeaders(res);
    res.setHeader('X-Request-Id', reqId);

    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      log('info', { reqId, ip, method: req.method, path: url.pathname, status: res.statusCode, ms: Math.round(ms) });
    });

    try {
      const corsOk = applyCors(req, res, config);
      if (req.method === 'OPTIONS' && isApi) {
        res.writeHead(corsOk ? 204 : 403);
        return res.end();
      }
      if (isApi) await handleApi(req, res, url, ip, reqId);
      else rootInfo(req, res);
    } catch (err) {
      sendError(res, err, reqId, log);
    }
    return undefined;
  }

  const server = http.createServer((req, res) => { handle(req, res); });
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  server.on('close', () => { apiLimiter.stop(); loginLimiter.stop(); });

  // Bersihkan sesi kedaluwarsa tiap jam.
  const cleaner = setInterval(() => {
    try {
      db.prepare(`DELETE FROM sessions WHERE expires_at < ? OR revoked_at < ?`)
        .run(new Date().toISOString(), new Date(Date.now() - 7 * 86400_000).toISOString());
    } catch (err) { log('error', { message: err.message }); }
  }, 3600_000);
  cleaner.unref();
  server.on('close', () => clearInterval(cleaner));

  return { server, app };
}

module.exports = { createApp };
