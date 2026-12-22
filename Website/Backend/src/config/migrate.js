'use strict';
const { DataTypes } = require('sequelize');
const sequelize = require('./database');

/** Migrasi kecil untuk database lama: tambah kolom products.stock bila belum ada. Aman dijalankan berulang. */
async function migrate() {
  const qi = sequelize.getQueryInterface();
  const tables = (await qi.showAllTables()).map((x) => (typeof x === 'string' ? x : (x.tableName || x.TABLE_NAME)));
  // Tabel token lupa password (fitur baru).
  if (!tables.includes('password_resets')) await sequelize.models.PasswordReset.sync();
  if (!tables.includes('deleted_users')) await sequelize.models.DeletedUser.sync();
  if (tables.includes('audit_logs') && !(await qi.describeTable('audit_logs')).user_agent) {
    await qi.addColumn('audit_logs', 'user_agent', { type: DataTypes.STRING(255), allowNull: true });
  }
  if (tables.includes('user_settings')) {
    const us = await qi.describeTable('user_settings');
    for (const col of ['notif_admin_product_new', 'notif_admin_product_edit', 'notif_admin_sale']) {
      if (!us[col]) await qi.addColumn('user_settings', col, { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: true });
    }
  }
  if (tables.includes('audit_logs') && !(await qi.describeTable('audit_logs')).device) {
    await qi.addColumn('audit_logs', 'device', { type: DataTypes.STRING(100), allowNull: true });
  }
  if (!tables.includes('products')) return;
  const cols = await qi.describeTable('products');
  if (!cols.stock) {
    await qi.addColumn('products', 'stock', { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 });
    // Produk yang sudah ada mulai dengan stok sebanyak porsi resepnya.
    await sequelize.query('UPDATE products SET stock = portions');
  }
  await migrateIcons();
  if (tables.includes('categories') && tables.includes('app_settings')) await migrateCategories();
}

/** Ubah emoji lama di database menjadi kunci ikon SVG (produk dan notifikasi). Aman dijalankan berulang. */
async function migrateIcons() {
  const { normalizeIcon, normalizeNotifIcon } = require('../lib/icons');
  const fix = async (table, col, fn, reset) => {
    const [rows] = await sequelize.query(`SELECT DISTINCT ${col} AS v FROM ${table}`);
    for (const { v } of rows) {
      const next = reset ? '' : fn(v);
      if (next !== v) await sequelize.query(`UPDATE ${table} SET ${col} = ? WHERE ${col} <=> ?`, { replacements: [next, v] });
    }
  };
  await fix('products', 'emoji', normalizeIcon);
  await fix('notifications', 'icon', normalizeNotifIcon);
  await fix('product_costs', 'emoji', null, true); // item bahan/biaya tidak memakai ikon
}

/** Tambah kategori bawaan baru (Fashion, Elektronik, Rumah Tangga) sekali saja agar cocok dengan pilihan ikon. */
async function migrateCategories() {
  const { Category, AppSetting } = sequelize.models;
  const [flag] = await AppSetting.findOrCreate({ where: { key: 'seed_categories_v2' }, defaults: { value: '0' } });
  if (flag.value === '1') return;
  const names = ['Fashion', 'Elektronik', 'Rumah Tangga & Kebutuhan Harian'];
  let order = (await Category.max('sort_order')) || 0;
  for (const name of names) {
    order += 1;
    await Category.findOrCreate({ where: { name }, defaults: { is_active: true, sort_order: order } });
  }
  await flag.update({ value: '1' });
}

module.exports = { migrate, migrateIcons, migrateCategories };
