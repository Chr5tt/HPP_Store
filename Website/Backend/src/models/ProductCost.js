'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const ProductCost = sequelize.define('ProductCost', {
  id: id(), product_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  kind: { type: DataTypes.ENUM('bahan', 'biaya'), allowNull: false },
  name: { type: DataTypes.STRING(191), allowNull: false }, emoji: { type: DataTypes.STRING(32), defaultValue: '' },
  amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 }, sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { ...common, tableName: 'product_costs' });

module.exports = ProductCost;
