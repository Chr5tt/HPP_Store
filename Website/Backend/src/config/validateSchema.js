'use strict';
const sequelize = require('./database');

/** Tabel yang dipakai model Sequelize, dibaca dari definisi model agar tidak ada daftar ganda. */
const requiredTables = () => Object.values(sequelize.models).map((m) => m.getTableName());
const columnsOf = (model) => Object.values(model.rawAttributes).map((a) => a.field || a.fieldName);

async function validateSchema() {
  const qi = sequelize.getQueryInterface();
  const found = (await qi.showAllTables()).map((x) => (typeof x === 'string' ? x : (x.tableName || x.TABLE_NAME)));
  const missing = requiredTables().filter((t) => !found.includes(t));
  if (missing.length) {
    throw new Error(`Database ${process.env.DB_NAME} belum lengkap. Tabel yang tidak ditemukan: ${missing.join(', ')}. Jalankan "npm run bootstrap" untuk membuat tabel, atau impor dump MySQL.`);
  }
  const problems = [];
  for (const model of Object.values(sequelize.models)) {
    const actual = Object.keys(await qi.describeTable(model.getTableName()));
    const lacking = columnsOf(model).filter((c) => !actual.includes(c));
    if (lacking.length) problems.push(`${model.getTableName()}: ${lacking.join(', ')}`);
  }
  if (problems.length) throw new Error(`Kolom berikut tidak ada di database ${process.env.DB_NAME} (skema tidak cocok dengan model) -> ${problems.join(' | ')}`);
  return true;
}
module.exports = { validateSchema, requiredTables };
