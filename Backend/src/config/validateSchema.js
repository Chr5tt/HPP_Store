'use strict';
const sequelize = require('./database');
const REQUIRED_TABLES = ['users','sessions','stores','user_settings','categories','products','product_costs','hpp_history','sales','notifications','audit_logs','app_settings'];
async function validateSchema() {
  const found = await sequelize.getQueryInterface().showAllTables();
  const names = found.map(x => typeof x === 'string' ? x : (x.tableName || x.TABLE_NAME));
  const missing = REQUIRED_TABLES.filter(t => !names.includes(t));
  if (missing.length) throw new Error(`Database ${process.env.DB_NAME} belum lengkap. Tabel yang tidak ditemukan: ${missing.join(', ')}. Impor dump MySQL terlebih dahulu.`);
  return true;
}
module.exports = { validateSchema, REQUIRED_TABLES };
