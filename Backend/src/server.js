'use strict';
const { loadConfig } = require('./config');
const { openDb } = require('./db');
const { bootstrap } = require('./bootstrap');
const { createApp } = require('./app');

async function main() {
  const config = loadConfig();
  const db = openDb(config.dbPath);
  const { createdAdmin } = await bootstrap(db, config);
  const { server } = createApp({ db, config });

  server.listen(config.port, config.host, () => {
    console.log(`WarungKu HPP berjalan di http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port} (${config.env})`);
    if (createdAdmin) {
      console.log('\nAkun admin pertama dibuat:');
      console.log(`  Email   : ${createdAdmin.email}`);
      console.log(`  Password: ${createdAdmin.password}${createdAdmin.generated ? '   (acak, catat sekarang, harus diganti saat login pertama)' : ''}`);
      if (!createdAdmin.generated && !process.env.ADMIN_PASSWORD) console.log('  Ini password bawaan untuk development. Isi ADMIN_PASSWORD di .env sebelum production.');
      console.log('');
    }
  });

  const shutdown = (signal) => {
    console.log(`\n${signal} diterima, menutup server...`);
    server.close(() => {
      try { db.close(); } catch { /* sudah tertutup */ }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
