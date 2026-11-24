'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const Category = sequelize.define('Category', {
  id: id(), name: { type: DataTypes.STRING(191), allowNull: false, unique: true },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }, sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { ...common, tableName: 'categories' });

module.exports = Category;
