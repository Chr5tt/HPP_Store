'use strict';
const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express5');
const apiRouter = require('./routes');
const { optionalAuth } = require('./middleware/authMiddleware');
const { typeDefs, resolvers, buildContext } = require('./graphql');
const { sequelize } = require('./models');
const { HttpError } = require('./lib/errors');
const pkg = require('../package.json');

const isProd = () => process.env.NODE_ENV === 'production';

/** Ubah error apa pun menjadi { status, body } yang aman dikirim ke klien. */
function describeError(err) {
  if (err instanceof HttpError) {
    return { status: err.status, body: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } };
  }
  if (err?.type === 'entity.parse.failed') return { status: 400, body: { code: 'BAD_REQUEST', message: 'Format JSON tidak valid.' } };
  if (err?.type === 'entity.too.large') return { status: 413, body: { code: 'PAYLOAD_TOO_LARGE', message: 'Ukuran data terlalu besar.' } };
  if (err?.name === 'SequelizeUniqueConstraintError' || err?.name === 'SequelizeForeignKeyConstraintError') {
    return { status: 409, body: { code: 'DATABASE_CONFLICT', message: 'Data bertentangan dengan data yang sudah ada atau relasi database.' } };
  }
  if (err?.name === 'SequelizeValidationError') return { status: 422, body: { code: 'VALIDATION_ERROR', message: 'Data yang dikirim tidak valid.' } };
  const status = Number(err?.status || err?.statusCode);
  if (status >= 400 && status < 500) return { status, body: { code: 'BAD_REQUEST', message: 'Permintaan tidak valid.' } };
  return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' } };
}

function corsOptions() {
  const origins = (process.env.CORS_ORIGIN || '').split(',').map((x) => x.trim()).filter(Boolean);
  let origin = origins.length ? origins : true;
  if (!origins.length && isProd()) {
    console.warn('CORS_ORIGIN kosong di production: permintaan lintas origin ditolak. Isi CORS_ORIGIN dengan alamat frontend.');
    origin = false;
  }
  return { origin, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Device-Model'], exposedHeaders: ['Content-Disposition'] };
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.TRUST_PROXY === '1');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(cors(corsOptions()));
  app.use(express.json({ limit: '1mb' }));
  // Express 5 membiarkan req.body undefined bila request tidak membawa body.
  app.use((req, res, next) => { if (req.body === undefined) req.body = {}; next(); });

  app.get('/', (req, res) => res.json({ data: { name: 'WarungKu HPP API', version: pkg.version, status: 'running', health: '/api/health', graphql: '/graphql' } }));
  app.use('/api', require('./lib/realtime').liveMiddleware);
  app.use('/api', apiRouter);

  const apollo = new ApolloServer({ typeDefs, resolvers, introspection: !isProd() });
  await apollo.start();
  app.use('/graphql', optionalAuth, expressMiddleware(apollo, { context: buildContext }));

  app.use((req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Rute tidak ditemukan.' } }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const { status, body } = describeError(err);
    if (err?.retryAfter) res.setHeader('Retry-After', String(err.retryAfter));
    if (status === 500 && !isProd()) console.error(err);
    res.status(status).json({ error: body });
  });
  app.locals.apollo = apollo;
  app.locals.sequelize = sequelize;
  return app;
}
module.exports = { createApp, describeError };
