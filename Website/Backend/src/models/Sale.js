'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const Sale = sequelize.define('Sale', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false }, product_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false }, unit_price: { type: DataTypes.BIGINT, allowNull: false },
  unit_hpp: { type: DataTypes.BIGINT, allowNull: false }, sold_at: { type: DataTypes.DATE, allowNull: false }, created_at: date(),
}, { ...common, tableName: 'sales' });

module.exports = Sale;
