'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const User = sequelize.define('User', {
  id: id(), name: { type: DataTypes.STRING(191), allowNull: false },
  email: { type: DataTypes.STRING(191), allowNull: false, unique: true },
  phone: { type: DataTypes.STRING(50), allowNull: false, defaultValue: '' },
  address: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
  password_hash: { type: DataTypes.STRING(255), allowNull: false },
  role: { type: DataTypes.ENUM('admin', 'user'), allowNull: false },
  status: { type: DataTypes.ENUM('active', 'disabled'), allowNull: false, defaultValue: 'active' },
  must_change_password: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  failed_attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  locked_until: DataTypes.DATE, last_login_at: DataTypes.DATE,
  created_at: date(), updated_at: date(),
}, { ...common, tableName: 'users' });

module.exports = User;
