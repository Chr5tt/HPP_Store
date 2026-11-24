'use strict';
const sequelize = require('../config/database');
const { DataTypes, common } = require('./helpers');

const AppSetting = sequelize.define('AppSetting', {
  key: { type: DataTypes.STRING(191), primaryKey: true }, value: { type: DataTypes.TEXT, allowNull: false },
}, { ...common, tableName: 'app_settings' });

module.exports = AppSetting;
