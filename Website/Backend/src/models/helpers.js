'use strict';
const { DataTypes } = require('sequelize');

const common = { timestamps: false, freezeTableName: true };
const id = () => ({ type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true });
const date = () => ({ type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW });

module.exports = { DataTypes, common, id, date };
