'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const HppHistory = sequelize.define('HppHistory', {
  id: id(), product_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  hpp_per_portion: { type: DataTypes.BIGINT, allowNull: false }, selling_price: { type: DataTypes.BIGINT, allowNull: false },
  margin_percent: DataTypes.DOUBLE, created_at: date(),
}, { ...common, tableName: 'hpp_history' });

module.exports = HppHistory;
