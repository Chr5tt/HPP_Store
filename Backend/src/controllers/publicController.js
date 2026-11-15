'use strict';
const { Op } = require('sequelize');
const { AppSetting, sequelize } = require('../models');

async function health(req, res) {
  let connected = true;
  try { await sequelize.authenticate(); } catch { connected = false; }
  res.status(connected ? 200 : 503).json({ data: { status: connected ? 'ok' : 'degraded', database: 'mysql', db_connected: connected, time: new Date().toISOString() } });
}

async function config(req, res) {
  const rows = await AppSetting.findAll({ where: { key: { [Op.in]: ['registration_open', 'contact_whatsapp', 'contact_email', 'contact_instagram', 'contact_website'] } } });
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ data: {
    app_name: 'WarungKu HPP',
    registration_open: s.registration_open !== undefined ? s.registration_open !== '0' : true,
    contact: { whatsapp: s.contact_whatsapp || '', email: s.contact_email || '', instagram: s.contact_instagram || '', website: s.contact_website || '' },
  } });
}

module.exports = { health, config };
