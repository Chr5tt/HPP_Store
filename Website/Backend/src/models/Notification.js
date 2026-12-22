'use strict';
const sequelize = require('../config/database');
const { DataTypes, common, id, date } = require('./helpers');

const Notification = sequelize.define('Notification', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false }, type: { type: DataTypes.STRING(30), defaultValue: 'info' },
  icon: { type: DataTypes.STRING(32), defaultValue: 'bell' }, color: { type: DataTypes.STRING(32), defaultValue: 'orange' },
  title: { type: DataTypes.STRING(191), allowNull: false }, body: { type: DataTypes.TEXT, allowNull: false },
  is_read: { type: DataTypes.BOOLEAN, defaultValue: false }, created_at: date(),
}, { ...common, tableName: 'notifications' });

module.exports = Notification;
