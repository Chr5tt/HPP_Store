'use strict';
const { Op } = require('sequelize');
const { User, Store, UserSetting } = require('../models');
const { check } = require('../lib/validate');
const { E } = require('../lib/errors');
const { safeUser } = require('../lib/http');

const getProfile = (req, res) => res.json({ data: safeUser(req.user) });

async function updateProfile(req, res) {
  const v = check(req.body, {
    name: { type: 'string', min: 2, max: 191, label: 'Nama' },
    email: { type: 'email', max: 191, label: 'Email' },
    phone: { type: 'phone', allowEmpty: true, max: 50, label: 'Telepon' },
    address: { type: 'string', allowEmpty: true, max: 500, label: 'Alamat' },
  }, { partial: true });
  if (v.email && await User.findOne({ where: { email: v.email, id: { [Op.ne]: req.user.id } } })) throw E.conflict('EMAIL_TAKEN', 'Email sudah digunakan.');
  await req.user.update({ ...v, updated_at: new Date() });
  res.json({ data: safeUser(req.user) });
}

async function getStore(req, res) {
  res.json({ data: await Store.findOne({ where: { user_id: req.user.id } }) });
}

async function updateStore(req, res) {
  const store = await Store.findOne({ where: { user_id: req.user.id } });
  if (!store) throw E.notFound('Data toko tidak ditemukan.');
  const v = check(req.body, {
    name: { type: 'string', max: 191, label: 'Nama toko' },
    open_time: { type: 'time', label: 'Jam buka' },
    close_time: { type: 'time', label: 'Jam tutup' },
    address: { type: 'string', allowEmpty: true, max: 500, label: 'Alamat' },
  }, { partial: true });
  if ((v.open_time || v.close_time) && (v.open_time ?? store.open_time) >= (v.close_time ?? store.close_time)) {
    throw E.validation({ close_time: 'Jam tutup harus setelah jam buka.' }, 'Jam tutup harus setelah jam buka.');
  }
  await store.update(v);
  res.json({ data: store });
}

async function getSettings(req, res) {
  res.json({ data: await UserSetting.findByPk(req.user.id) });
}

async function updateSettings(req, res) {
  const bool = { type: 'bool' };
  const v = check(req.body, {
    notif_admin_product_new: bool, notif_admin_product_edit: bool, notif_admin_sale: bool, notif_orders: bool, notif_hpp: bool, notif_weekly: bool, notif_promo: bool, dark_mode: bool, animations: bool, click_sound: bool,
    language: { type: 'enum', values: ['id', 'en'], label: 'Bahasa' },
  }, { partial: true });
  const [row] = await UserSetting.findOrCreate({ where: { user_id: req.user.id }, defaults: { user_id: req.user.id } });
  await row.update(v);
  res.json({ data: row });
}

module.exports = { getProfile, updateProfile, getStore, updateStore, getSettings, updateSettings };
