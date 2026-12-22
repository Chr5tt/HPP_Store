'use strict';
require('dotenv').config();
const { createApp } = require('./app');
const { sequelize } = require('./models');
const { validateSchema } = require('./config/validateSchema');

/** Ringkas error koneksi MySQL. Pesan AggregateError sering kosong, jadi kode error ikut ditampilkan. */
function describeFailure(err) {
  const inner = err.original || err.parent || err;
  const code = inner.code || (inner.errors && inner.errors[0] && inner.errors[0].code) || err.name;
  const hints = {
    ECONNREFUSED: 'MySQL tidak menerima koneksi. Pastikan server MySQL berjalan dan DB_HOST/DB_PORT di .env benar (coba DB_HOST=127.0.0.1).',
    ER_ACCESS_DENIED_ERROR: 'DB_USER atau DB_PASSWORD di .env salah.',
    ER_BAD_DB_ERROR: `Database "${process.env.DB_NAME}" belum ada. Jalankan "npm run bootstrap".`,
  };
  return [code, err.message, hints[code]].filter(Boolean).join(' | ');
}

async function start() {
  await sequelize.authenticate();
  require('./models');
  await require('./config/migrate').migrate();
  await validateSchema();
  console.log(`MySQL terhubung: ${process.env.DB_NAME}@${process.env.DB_HOST || '127.0.0.1'}`);
  const app = await createApp();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const server = app.listen(port, host, () => {
    console.log(`Express berjalan di http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
    console.log(`Apollo GraphQL: http://localhost:${port}/graphql`);
  });
  require('./lib/weeklySummary').startWeeklySummary();
  server.on('error', (err) => { console.error(`Server gagal listen di port ${port}: ${err.code || err.message}`); process.exit(1); });

  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      try { await app.locals.apollo.stop(); await sequelize.close(); } finally { process.exit(0); }
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

process.on('unhandledRejection', (reason) => console.error('Promise tidak tertangani:', reason));
start().catch((err) => { console.error('Gagal menjalankan backend:', describeFailure(err)); process.exit(1); });
