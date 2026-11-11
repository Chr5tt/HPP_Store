'use strict';
// Demo data sudah disertakan dalam dump MySQL. Script ini hanya memverifikasi koneksi.
const { sequelize, User, Product, Sale, Category } = require('./models');
(async()=>{
  try {
    await sequelize.authenticate();
    const [users,products,sales,categories]=await Promise.all([User.count(),Product.count(),Sale.count(),Category.count()]);
    console.log('Database hpp_store siap:',{users,products,sales,categories});
    console.log('Data demo tidak ditambahkan ulang untuk menghindari duplikasi.');
  } catch(e) { console.error('Gagal memeriksa database:',e.message); process.exitCode=1; }
  finally { await sequelize.close(); }
})();
