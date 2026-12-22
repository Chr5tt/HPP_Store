'use strict';
require('dotenv').config();
const mysql = require('mysql2/promise');
const { sequelize, Category, AppSetting, User, UserSetting } = require('./models');
const { hashPassword } = require('./lib/security');

/** Buat database bila belum ada. Tidak menyentuh database yang sudah berisi. */
async function ensureDatabase() {
  const name = process.env.DB_NAME;
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error('DB_NAME hanya boleh berisi huruf, angka, dan underscore.');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD || undefined,
  });
  try { await conn.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`); }
  finally { await conn.end(); }
}

async function bootstrap() {
  await ensureDatabase();
  await sequelize.authenticate();
  // sync() tanpa opsi hanya membuat tabel yang belum ada. Tabel dan data dari dump tidak diubah.
  await sequelize.sync();
  await require('./config/migrate').migrate();

  const defaults = ['Makanan', 'Minuman', 'Snack', 'Fashion', 'Elektronik', 'Rumah Tangga & Kebutuhan Harian'];
  for (let i = 0; i < defaults.length; i++) {
    await Category.findOrCreate({ where: { name: defaults[i] }, defaults: { is_active: true, sort_order: i + 1 } });
  }
  await AppSetting.findOrCreate({ where: { key: 'registration_open' }, defaults: { value: '1' } });

  const email = (process.env.ADMIN_EMAIL || 'admin@warungku.id').toLowerCase();
  let admin = await User.findOne({ where: { email } });
  if (!admin && !process.env.ADMIN_PASSWORD) {
    console.warn(`Admin ${email} belum ada dan ADMIN_PASSWORD kosong di .env. Isi ADMIN_PASSWORD lalu jalankan "npm run bootstrap" lagi.`);
  } else if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'Administrator', email, phone: '', address: '',
      password_hash: await hashPassword(process.env.ADMIN_PASSWORD), role: 'admin', status: 'active',
      must_change_password: false, failed_attempts: 0,
    });
    await UserSetting.findOrCreate({ where: { user_id: admin.id }, defaults: { user_id: admin.id } });
    console.log(`Admin dibuat: ${email}`);
  }
  return { admin };
}

if (require.main === module) {
  bootstrap()
    .then(() => { console.log('Bootstrap MySQL selesai.'); return sequelize.close(); })
    .catch((e) => { console.error('Bootstrap gagal:', [e.original?.code || e.code, e.message].filter(Boolean).join(' | ')); process.exit(1); });
}
module.exports = { bootstrap, ensureDatabase };
