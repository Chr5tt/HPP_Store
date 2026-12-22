'use strict';
// Model dipecah satu file per tabel. Relasinya ada di associations.js.
const sequelize = require('../config/database');

const models = {
  User: require('./User'),
  Session: require('./Session'),
  Store: require('./Store'),
  UserSetting: require('./UserSetting'),
  Category: require('./Category'),
  Product: require('./Product'),
  ProductCost: require('./ProductCost'),
  HppHistory: require('./HppHistory'),
  Sale: require('./Sale'),
  Notification: require('./Notification'),
  AuditLog: require('./AuditLog'),
  AppSetting: require('./AppSetting'),
  PasswordReset: require('./PasswordReset'),
  DeletedUser: require('./DeletedUser'),
};

require('./associations')(models);

module.exports = { sequelize, ...models };
