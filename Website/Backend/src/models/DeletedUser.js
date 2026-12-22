'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

/** Arsip akun yang dihapus admin: ringkasan akun saat dihapus (datanya sendiri ikut dihapus). */
const DeletedUser = sequelize.define('DeletedUser', {
  id: id(), original_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  name: { type: DataTypes.STRING(191), allowNull: false }, email: { type: DataTypes.STRING(191), allowNull: false },
  phone: DataTypes.STRING(32), role: DataTypes.STRING(16), store_name: DataTypes.STRING(191),
  product_count: { type: DataTypes.INTEGER, defaultValue: 0 }, sale_count: { type: DataTypes.INTEGER, defaultValue: 0 },
  units_sold: { type: DataTypes.BIGINT, defaultValue: 0 }, revenue: { type: DataTypes.BIGINT, defaultValue: 0 }, profit: { type: DataTypes.BIGINT, defaultValue: 0 },
  registered_at: DataTypes.DATE, deleted_by: DataTypes.INTEGER.UNSIGNED, deleted_by_email: DataTypes.STRING(191), deleted_at: date(),
}, { ...common, tableName: 'deleted_users' });

module.exports = DeletedUser;
