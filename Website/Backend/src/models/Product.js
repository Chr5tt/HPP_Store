'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const Product = sequelize.define('Product', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false }, category_id: DataTypes.INTEGER.UNSIGNED,
  name: { type: DataTypes.STRING(191), allowNull: false }, emoji: { type: DataTypes.STRING(32), defaultValue: 'bowl' },
  portions: { type: DataTypes.INTEGER, allowNull: false },
  // Sisa porsi yang bisa dijual. Berkurang tiap penjualan, ditambah manual oleh pemilik.
  stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, selling_price: { type: DataTypes.BIGINT, allowNull: false },
  total_bahan: { type: DataTypes.BIGINT, defaultValue: 0 }, total_biaya: { type: DataTypes.BIGINT, defaultValue: 0 },
  hpp_total: { type: DataTypes.BIGINT, defaultValue: 0 }, hpp_per_portion: { type: DataTypes.BIGINT, defaultValue: 0 },
  profit_per_portion: { type: DataTypes.BIGINT, defaultValue: 0 }, margin_percent: DataTypes.DOUBLE,
  deleted_at: DataTypes.DATE, created_at: date(), updated_at: date(),
}, { ...common, tableName: 'products' });

module.exports = Product;
