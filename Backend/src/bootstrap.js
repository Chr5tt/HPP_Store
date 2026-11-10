'use strict';
const { hashPassword, randomPassword } = require('./lib/security');

const DEFAULT_CATEGORIES = ['Makanan', 'Minuman', 'Snack'];

const DEFAULT_APP_SETTINGS = {
  registration_open: '1',
  contact_whatsapp: '0812-3456-7890',
  contact_email: 'help@warungku.id',
  contact_instagram: '@warungku.id',
  contact_website: 'warungku.id',
};

/** Menyiapkan data dasar: kategori, pengaturan aplikasi, dan akun admin pertama. */
async function bootstrap(db, config) {
  const catCount = db.prepare('SELECT COUNT(*) AS n FROM categories').get().n;
  if (catCount === 0) {
    const ins = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)');
    DEFAULT_CATEGORIES.forEach((name, i) => ins.run(name, i + 1));
  }

  for (const [k, v] of Object.entries(DEFAULT_APP_SETTINGS)) {
    db.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)').run(k, v);
  }

  const hasAdmin = db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role = 'admin'`).get().n > 0;
  if (hasAdmin) return { createdAdmin: null };

  let password = config.admin.password;
  let generated = false;
  if (!password) {
    if (config.isProd) {
      password = randomPassword(16);
      generated = true;
    } else {
      password = 'Admin12345';
    }
  }
  const hash = await hashPassword(password);
  const r = db
    .prepare(`INSERT INTO users (name, email, password_hash, role, must_change_password) VALUES (?,?,?,'admin',?)`)
    .run(config.admin.name, config.admin.email, hash, generated ? 1 : 0);
  db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(Number(r.lastInsertRowid));
  return { createdAdmin: { email: config.admin.email, password, generated } };
}

module.exports = { bootstrap, DEFAULT_APP_SETTINGS };
