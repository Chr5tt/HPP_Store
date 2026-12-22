'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const AuditLog = sequelize.define('AuditLog', {
  id: id(), user_id: DataTypes.INTEGER.UNSIGNED, actor_email: DataTypes.STRING(191), action: { type: DataTypes.STRING(191), allowNull: false },
  entity: DataTypes.STRING(191), entity_id: DataTypes.INTEGER, ip: DataTypes.STRING(64), user_agent: DataTypes.STRING(255), device: DataTypes.STRING(100), meta: DataTypes.TEXT('long'), created_at: date(),
}, { ...common, tableName: 'audit_logs' });

module.exports = AuditLog;
