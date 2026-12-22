'use strict';
// Menambah akun demo (siti@warung.com / Siti12345) beserta beberapa produk dan penjualan.
// Aman dijalankan berulang: bila akun demo sudah ada, tidak ada data yang ditambahkan.
require('dotenv').config();
const { sequelize, User, Store, UserSetting, Category, Product, ProductCost, HppHistory, Sale } = require('./models');
const { hashPassword } = require('./lib/security');
const { calculate } = require('./lib/hpp');

const DEMO_EMAIL = 'siti@warung.com';
const PRODUCTS = [
  { name: 'Nasi Goreng Spesial', emoji: 'noodle', category: 'Makanan', portions: 10, selling_price: 15000, items: [
    { kind: 'bahan', name: 'Beras 500g', amount: 6000 }, { kind: 'bahan', name: 'Telur 10 butir', amount: 20000 }, { kind: 'bahan', name: 'Bumbu', amount: 8000 },
    { kind: 'biaya', name: 'Gas & Listrik', amount: 5000 }, { kind: 'biaya', name: 'Tenaga Kerja', amount: 10000 }, { kind: 'biaya', name: 'Kemasan', amount: 3000 } ] },
  { name: 'Es Teh Manis', emoji: 'boba', category: 'Minuman', portions: 20, selling_price: 5000, items: [
    { kind: 'bahan', name: 'Teh dan gula', amount: 12000 }, { kind: 'biaya', name: 'Gelas plastik', amount: 8000 } ] },
];

async function seed() {
  await sequelize.authenticate();
  if (await User.findOne({ where: { email: DEMO_EMAIL } })) {
    console.log('Akun demo sudah ada. Tidak ada data yang ditambahkan.');
    return;
  }
  await sequelize.transaction(async (t) => {
    const user = await User.create({ name: 'Siti Aminah', email: DEMO_EMAIL, phone: '', address: '', password_hash: await hashPassword('Siti12345'), role: 'user', status: 'active' }, { transaction: t });
    await Store.create({ user_id: user.id, name: 'Warung Siti' }, { transaction: t });
    await UserSetting.create({ user_id: user.id }, { transaction: t });
    for (const def of PRODUCTS) {
      const category = await Category.findOne({ where: { name: def.category }, transaction: t });
      const calc = calculate(def);
      const product = await Product.create({
        user_id: user.id, category_id: category ? category.id : null, name: def.name, emoji: def.emoji, portions: def.portions, selling_price: def.selling_price,
        total_bahan: calc.total_bahan, total_biaya: calc.total_biaya, hpp_total: calc.hpp_total, hpp_per_portion: calc.hpp_per_portion,
        profit_per_portion: calc.profit_per_portion, margin_percent: calc.margin_percent,
      }, { transaction: t });
      await ProductCost.bulkCreate(def.items.map((x, i) => ({ product_id: product.id, ...x, sort_order: i })), { transaction: t });
      await HppHistory.create({ product_id: product.id, hpp_per_portion: calc.hpp_per_portion, selling_price: def.selling_price, margin_percent: calc.margin_percent }, { transaction: t });
      for (const daysAgo of [0, 1, 3, 8]) {
        await Sale.create({ user_id: user.id, product_id: product.id, quantity: 5 + daysAgo, unit_price: def.selling_price, unit_hpp: calc.hpp_per_portion, sold_at: new Date(Date.now() - daysAgo * 86_400_000) }, { transaction: t });
      }
    }
  });
  console.log(`Akun demo dibuat: ${DEMO_EMAIL} / Siti12345 (2 produk, 8 penjualan).`);
}

seed()
  .catch((e) => { console.error('Seed gagal:', [e.original?.code || e.code, e.message].filter(Boolean).join(' | ')); process.exitCode = 1; })
  .finally(() => sequelize.close());
