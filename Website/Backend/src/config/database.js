'use strict';
const { Sequelize } = require('sequelize');
require('dotenv').config();

if (!process.env.DB_NAME || !process.env.DB_USER) {
  throw new Error('DB_NAME dan DB_USER wajib diatur pada file .env');
}

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD || null,
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql',
    dialectModule: require('mysql2'),
    timezone: '+00:00',
    dialectOptions: { supportBigNumbers: true, bigNumberStrings: false },
    logging: process.env.SQL_LOG === '1' ? console.log : false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { freezeTableName: true, timestamps: false },
  }
);
module.exports = sequelize;
