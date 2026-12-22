'use strict';

/** Semua relasi antar-model. Dipanggil sekali dari models/index.js. */
module.exports = function setupAssociations(m) {
  const { User, Session, Store, UserSetting, Category, Product, ProductCost, HppHistory, Sale, Notification, AuditLog, PasswordReset } = m;

  // Akun
  User.hasMany(Session, { foreignKey: 'user_id', onDelete: 'CASCADE' });
  Session.belongsTo(User, { foreignKey: 'user_id' });
  User.hasOne(Store, { foreignKey: 'user_id' });
  Store.belongsTo(User, { foreignKey: 'user_id' });
  User.hasOne(UserSetting, { foreignKey: 'user_id' });
  UserSetting.belongsTo(User, { foreignKey: 'user_id' });

  // Produk
  User.hasMany(Product, { foreignKey: 'user_id' });
  Product.belongsTo(User, { foreignKey: 'user_id' });
  Category.hasMany(Product, { foreignKey: 'category_id' });
  Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
  Product.hasMany(ProductCost, { foreignKey: 'product_id', as: 'items', onDelete: 'CASCADE' });
  ProductCost.belongsTo(Product, { foreignKey: 'product_id' });
  Product.hasMany(HppHistory, { foreignKey: 'product_id', as: 'history', onDelete: 'CASCADE' });
  HppHistory.belongsTo(Product, { foreignKey: 'product_id' });

  // Penjualan
  Product.hasMany(Sale, { foreignKey: 'product_id' });
  Sale.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
  User.hasMany(Sale, { foreignKey: 'user_id' });
  Sale.belongsTo(User, { foreignKey: 'user_id' });

  // Notifikasi dan audit
  User.hasMany(Notification, { foreignKey: 'user_id' });
  Notification.belongsTo(User, { foreignKey: 'user_id' });
  User.hasMany(AuditLog, { foreignKey: 'user_id' });
  AuditLog.belongsTo(User, { foreignKey: 'user_id' });
  User.hasMany(PasswordReset, { foreignKey: 'user_id', onDelete: 'CASCADE' });
  PasswordReset.belongsTo(User, { foreignKey: 'user_id' });
};
