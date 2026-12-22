'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

/** Token reset password sekali pakai. Yang disimpan hanya hash-nya. */
const PasswordReset = sequelize.define('PasswordReset', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  token_hash: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  expires_at: { type: DataTypes.DATE, allowNull: false }, used_at: DataTypes.DATE,
  ip: DataTypes.STRING(64), created_at: date(),
}, { ...common, tableName: 'password_resets' });

module.exports = PasswordReset;
