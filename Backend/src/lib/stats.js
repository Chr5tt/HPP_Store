'use strict';
const { Sale, sequelize } = require('../models');

/** Total unit dan omzet penjualan, opsional difilter dengan where Sequelize. */
async function salesTotals(where = {}) {
  const row = await Sale.findOne({
    attributes: [
      [sequelize.literal('COALESCE(SUM(`quantity`), 0)'), 'units'],
      [sequelize.literal('COALESCE(SUM(`quantity` * `unit_price`), 0)'), 'revenue'],
    ],
    where, raw: true,
  });
  return { units: Number(row?.units || 0), revenue: Number(row?.revenue || 0) };
}

module.exports = { salesTotals };
