'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const Store = sequelize.define('Store', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
  name: { type: DataTypes.STRING(191), allowNull: false },
  open_time: { type: DataTypes.TIME, allowNull: false, defaultValue: '08:00:00' },
  close_time: { type: DataTypes.TIME, allowNull: false, defaultValue: '21:00:00' },
  address: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
}, { ...common, tableName: 'stores' });

module.exports = Store;
