'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const NOW = `strftime('%Y-%m-%dT%H:%M:%fZ','now')`;

const MIGRATIONS = [
  /* v1: skema awal */
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin','user')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
    must_change_password INTEGER NOT NULL DEFAULT 0,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    last_login_at TEXT,
    created_at TEXT NOT NULL DEFAULT (${NOW}),
    updated_at TEXT NOT NULL DEFAULT (${NOW})
  );

  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    ip TEXT,
    user_agent TEXT,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT (${NOW})
  );
  CREATE INDEX idx_sessions_user ON sessions(user_id);

  CREATE TABLE stores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    open_time TEXT NOT NULL DEFAULT '08:00',
    close_time TEXT NOT NULL DEFAULT '21:00',
    address TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE user_settings (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    notif_orders INTEGER NOT NULL DEFAULT 1,
    notif_hpp INTEGER NOT NULL DEFAULT 1,
    notif_weekly INTEGER NOT NULL DEFAULT 0,
    notif_promo INTEGER NOT NULL DEFAULT 0,
    dark_mode INTEGER NOT NULL DEFAULT 0,
    animations INTEGER NOT NULL DEFAULT 1,
    click_sound INTEGER NOT NULL DEFAULT 0,
    language TEXT NOT NULL DEFAULT 'id' CHECK (language IN ('id','en'))
  );

  CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id),
    name TEXT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '🍽️',
    portions INTEGER NOT NULL CHECK (portions > 0),
    selling_price INTEGER NOT NULL CHECK (selling_price >= 0),
    total_bahan INTEGER NOT NULL DEFAULT 0,
    total_biaya INTEGER NOT NULL DEFAULT 0,
    hpp_total INTEGER NOT NULL DEFAULT 0,
    hpp_per_portion INTEGER NOT NULL DEFAULT 0,
    profit_per_portion INTEGER NOT NULL DEFAULT 0,
    margin_percent REAL,
    deleted_at TEXT,
    created_at TEXT NOT NULL DEFAULT (${NOW}),
    updated_at TEXT NOT NULL DEFAULT (${NOW})
  );
  CREATE INDEX idx_products_user ON products(user_id, deleted_at);
  CREATE UNIQUE INDEX uq_products_user_name ON products(user_id, name COLLATE NOCASE) WHERE deleted_at IS NULL;

  CREATE TABLE product_costs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('bahan','biaya')),
    name TEXT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '',
    amount INTEGER NOT NULL CHECK (amount >= 0),
    sort_order INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_costs_product ON product_costs(product_id);

  CREATE TABLE hpp_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    hpp_per_portion INTEGER NOT NULL,
    selling_price INTEGER NOT NULL,
    margin_percent REAL,
    created_at TEXT NOT NULL DEFAULT (${NOW})
  );
  CREATE INDEX idx_hist_product ON hpp_history(product_id, created_at);

  CREATE TABLE sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price INTEGER NOT NULL,
    unit_hpp INTEGER NOT NULL,
    sold_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (${NOW})
  );
  CREATE INDEX idx_sales_user_date ON sales(user_id, sold_at);
  CREATE INDEX idx_sales_product ON sales(product_id);

  CREATE TABLE notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'info',
    icon TEXT NOT NULL DEFAULT '🔔',
    color TEXT NOT NULL DEFAULT 'orange',
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (${NOW})
  );
  CREATE INDEX idx_notif_user ON notifications(user_id, is_read, created_at);

  CREATE TABLE audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actor_email TEXT,
    action TEXT NOT NULL,
    entity TEXT,
    entity_id INTEGER,
    ip TEXT,
    meta TEXT,
    created_at TEXT NOT NULL DEFAULT (${NOW})
  );
  CREATE INDEX idx_audit_created ON audit_logs(created_at);
  CREATE INDEX idx_audit_user ON audit_logs(user_id);

  CREATE TABLE app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

function migrate(db) {
  const current = db.prepare('PRAGMA user_version').get().user_version;
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');
  migrate(db);
  return db;
}

function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* sudah di-rollback */ }
    throw err;
  }
}

const nowIso = () => new Date().toISOString();

module.exports = { openDb, transaction, nowIso };
