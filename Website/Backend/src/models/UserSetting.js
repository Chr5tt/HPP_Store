'use strict';
const sequelize = require('../config/database');
const { DataTypes, common } = require('./helpers');

const UserSetting = sequelize.define('UserSetting', {
  user_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true },
  notif_orders: { type: DataTypes.BOOLEAN, defaultValue: true }, notif_hpp: { type: DataTypes.BOOLEAN, defaultValue: true },
  notif_weekly: { type: DataTypes.BOOLEAN, defaultValue: false }, notif_promo: { type: DataTypes.BOOLEAN, defaultValue: false },
  dark_mode: { type: DataTypes.BOOLEAN, defaultValue: false }, animations: { type: DataTypes.BOOLEAN, defaultValue: true },
  click_sound: { type: DataTypes.BOOLEAN, defaultValue: false },
  notif_admin_product_new: { type: DataTypes.BOOLEAN, defaultValue: true }, notif_admin_product_edit: { type: DataTypes.BOOLEAN, defaultValue: true }, notif_admin_sale: { type: DataTypes.BOOLEAN, defaultValue: true }, language: { type: DataTypes.ENUM('id', 'en'), defaultValue: 'id' },
}, { ...common, tableName: 'user_settings' });

module.exports = UserSetting;
