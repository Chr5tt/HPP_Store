'use strict';
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const common = { timestamps: false, freezeTableName: true };
// Fungsi pabrik: Sequelize memodifikasi objek atribut, jadi objek yang dipakai ulang membuat atribut saling menimpa.
const id = () => ({ type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true });
const date = () => ({ type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW });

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

const Session = sequelize.define('Session', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  token_hash: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  expires_at: { type: DataTypes.DATE, allowNull: false }, ip: DataTypes.STRING(64),
  user_agent: DataTypes.STRING(500), revoked_at: DataTypes.DATE, created_at: date(),
}, { ...common, tableName: 'sessions' });

const Store = sequelize.define('Store', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
  name: { type: DataTypes.STRING(191), allowNull: false },
  open_time: { type: DataTypes.TIME, allowNull: false, defaultValue: '08:00:00' },
  close_time: { type: DataTypes.TIME, allowNull: false, defaultValue: '21:00:00' },
  address: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
}, { ...common, tableName: 'stores' });

const UserSetting = sequelize.define('UserSetting', {
  user_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true },
  notif_orders: { type: DataTypes.BOOLEAN, defaultValue: true }, notif_hpp: { type: DataTypes.BOOLEAN, defaultValue: true },
  notif_weekly: { type: DataTypes.BOOLEAN, defaultValue: false }, notif_promo: { type: DataTypes.BOOLEAN, defaultValue: false },
  dark_mode: { type: DataTypes.BOOLEAN, defaultValue: false }, animations: { type: DataTypes.BOOLEAN, defaultValue: true },
  click_sound: { type: DataTypes.BOOLEAN, defaultValue: false }, language: { type: DataTypes.ENUM('id', 'en'), defaultValue: 'id' },
}, { ...common, tableName: 'user_settings' });

const Category = sequelize.define('Category', {
  id: id(), name: { type: DataTypes.STRING(191), allowNull: false, unique: true },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }, sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { ...common, tableName: 'categories' });

const Product = sequelize.define('Product', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false }, category_id: DataTypes.INTEGER.UNSIGNED,
  name: { type: DataTypes.STRING(191), allowNull: false }, emoji: { type: DataTypes.STRING(32), defaultValue: '🍽️' },
  portions: { type: DataTypes.INTEGER, allowNull: false }, selling_price: { type: DataTypes.BIGINT, allowNull: false },
  total_bahan: { type: DataTypes.BIGINT, defaultValue: 0 }, total_biaya: { type: DataTypes.BIGINT, defaultValue: 0 },
  hpp_total: { type: DataTypes.BIGINT, defaultValue: 0 }, hpp_per_portion: { type: DataTypes.BIGINT, defaultValue: 0 },
  profit_per_portion: { type: DataTypes.BIGINT, defaultValue: 0 }, margin_percent: DataTypes.DOUBLE,
  deleted_at: DataTypes.DATE, created_at: date(), updated_at: date(),
}, { ...common, tableName: 'products' });

const ProductCost = sequelize.define('ProductCost', {
  id: id(), product_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  kind: { type: DataTypes.ENUM('bahan', 'biaya'), allowNull: false },
  name: { type: DataTypes.STRING(191), allowNull: false }, emoji: { type: DataTypes.STRING(32), defaultValue: '' },
  amount: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 }, sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { ...common, tableName: 'product_costs' });

const HppHistory = sequelize.define('HppHistory', {
  id: id(), product_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  hpp_per_portion: { type: DataTypes.BIGINT, allowNull: false }, selling_price: { type: DataTypes.BIGINT, allowNull: false },
  margin_percent: DataTypes.DOUBLE, created_at: date(),
}, { ...common, tableName: 'hpp_history' });

const Sale = sequelize.define('Sale', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false }, product_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false }, unit_price: { type: DataTypes.BIGINT, allowNull: false },
  unit_hpp: { type: DataTypes.BIGINT, allowNull: false }, sold_at: { type: DataTypes.DATE, allowNull: false }, created_at: date(),
}, { ...common, tableName: 'sales' });

const Notification = sequelize.define('Notification', {
  id: id(), user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false }, type: { type: DataTypes.STRING(30), defaultValue: 'info' },
  icon: { type: DataTypes.STRING(32), defaultValue: '🔔' }, color: { type: DataTypes.STRING(32), defaultValue: 'orange' },
  title: { type: DataTypes.STRING(191), allowNull: false }, body: { type: DataTypes.TEXT, allowNull: false },
  is_read: { type: DataTypes.BOOLEAN, defaultValue: false }, created_at: date(),
}, { ...common, tableName: 'notifications' });

const AuditLog = sequelize.define('AuditLog', {
  id: id(), user_id: DataTypes.INTEGER.UNSIGNED, actor_email: DataTypes.STRING(191), action: { type: DataTypes.STRING(191), allowNull: false },
  entity: DataTypes.STRING(191), entity_id: DataTypes.INTEGER, ip: DataTypes.STRING(64), meta: DataTypes.TEXT('long'), created_at: date(),
}, { ...common, tableName: 'audit_logs' });

const AppSetting = sequelize.define('AppSetting', {
  key: { type: DataTypes.STRING(191), primaryKey: true }, value: { type: DataTypes.TEXT, allowNull: false },
}, { ...common, tableName: 'app_settings' });

User.hasMany(Session, { foreignKey: 'user_id', onDelete: 'CASCADE' }); Session.belongsTo(User, { foreignKey: 'user_id' });
User.hasOne(Store, { foreignKey: 'user_id' }); Store.belongsTo(User, { foreignKey: 'user_id' });
User.hasOne(UserSetting, { foreignKey: 'user_id' }); UserSetting.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Product, { foreignKey: 'user_id' }); Product.belongsTo(User, { foreignKey: 'user_id' });
Category.hasMany(Product, { foreignKey: 'category_id' }); Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Product.hasMany(ProductCost, { foreignKey: 'product_id', as: 'items', onDelete: 'CASCADE' }); ProductCost.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(HppHistory, { foreignKey: 'product_id', as: 'history', onDelete: 'CASCADE' }); HppHistory.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(Sale, { foreignKey: 'product_id' }); Sale.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
User.hasMany(Sale, { foreignKey: 'user_id' }); Sale.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Notification, { foreignKey: 'user_id' }); Notification.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(AuditLog, { foreignKey: 'user_id' }); AuditLog.belongsTo(User, { foreignKey: 'user_id' });

module.exports = { sequelize, User, Session, Store, UserSetting, Category, Product, ProductCost, HppHistory, Sale, Notification, AuditLog, AppSetting };
