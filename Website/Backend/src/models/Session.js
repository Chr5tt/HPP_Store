'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const Session = sequelize.define('Session', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  token_hash: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  expires_at: { type: DataTypes.DATE, allowNull: false }, ip: DataTypes.STRING(64),
  user_agent: DataTypes.STRING(500), revoked_at: DataTypes.DATE, created_at: date(),
}, { ...common, tableName: 'sessions' });

module.exports = Session;
