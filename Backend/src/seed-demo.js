'use strict';
/**
 * Mengisi data contoh (Bu Siti dan Pak Budi) agar dashboard dan laporan langsung terlihat hidup.
 * Pemakaian: npm run seed:demo        (tolak di production kecuali --force)
 */
const { loadConfig } = require('./config');
const { openDb, transaction } = require('./db');
const { bootstrap } = require('./bootstrap');
const { hashPassword } = require('./lib/security');
const { calculate } = require('./lib/hpp');
const T = require('./lib/time');

const config = loadConfig();

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const MENU_SITI = [
  { name: 'Nasi Goreng Spesial', emoji: '🍜', cat: 'Makanan', portions: 10, price: 15000, base: 98,
    items: [['bahan', '🍚 Beras 500g', 6000], ['bahan', '🥚 Telur 10 butir', 20000], ['bahan', '🧄 Bumbu-bumbu', 8000], ['biaya', '🔥 Gas & Listrik', 5000], ['biaya', '👨‍🍳 Tenaga Kerja', 10000], ['biaya', '📦 Kemasan', 3000]] },
  { name: 'Es Teh Manis', emoji: '🥤', cat: 'Minuman', portions: 10, price: 5000, base: 120,
    items: [['bahan', '🍃 Teh & gula', 8000], ['bahan', '🧊 Es batu', 3000], ['biaya', '🥛 Gelas plastik', 4000]] },
  { name: 'Mie Ayam', emoji: '🍢', cat: 'Makanan', portions: 10, price: 13000, base: 85,
    items: [['bahan', '🍜 Mie & topping ayam', 52000], ['bahan', '🥬 Sayur & bumbu', 8000], ['biaya', '🔥 Gas & Listrik', 4000], ['biaya', '📦 Kemasan', 4000]] },
  { name: 'Ayam Geprek', emoji: '🍗', cat: 'Makanan', portions: 10, price: 18000, base: 60,
    items: [['bahan', '🍗 Ayam', 45000], ['bahan', '🌶️ Cabai & bumbu', 15000], ['biaya', '🔥 Gas & Listrik', 6000], ['biaya', '📦 Kemasan', 9000]] },
];

const MENU_BUDI = [
  { name: 'Pisang Goreng', emoji: '🍌', cat: 'Snack', portions: 20, price: 3000, base: 140,
    items: [['bahan', '🍌 Pisang', 30000], ['bahan', '🌾 Tepung & minyak', 12000], ['biaya', '🔥 Gas', 4000]] },
  { name: 'Kopi Susu', emoji: '☕', cat: 'Minuman', portions: 10, price: 12000, base: 90,
    items: [['bahan', '☕ Kopi & susu', 38000], ['biaya', '🥛 Gelas', 6000]] },
];

async function seedUser(db, { name, email, password, phone, address, storeName, menu, scale }) {
  const tz = config.tzOffsetHours;
  const hash = await hashPassword(password);
  const catId = (n) => db.prepare('SELECT id FROM categories WHERE name = ?').get(n).id;

  transaction(db, () => {
    const uid = Number(db.prepare(`INSERT INTO users (name, email, phone, address, password_hash, role) VALUES (?,?,?,?,?,'user')`)
      .run(name, email, phone, address, hash).lastInsertRowid);
    db.prepare('INSERT INTO stores (user_id, name, address) VALUES (?,?,?)').run(uid, storeName, address);
    db.prepare('INSERT INTO user_settings (user_id, notif_promo) VALUES (?, 1)').run(uid);

    const rand = rng(uid * 7919);
    const months = T.lastMonths(tz, 6);
    const monthScale = [0.55, 0.7, 0.5, 0.8, 0.65, 1.0];
    const nowMs = Date.now();
    const todayStart = Date.parse(T.todayStartIso(tz));

    for (const m of menu) {
      const calc = calculate({ portions: m.portions, items: m.items.map(([kind, n, amount]) => ({ kind, name: n, amount })), selling_price: m.price });
      const createdAt = new Date(nowMs - 190 * 86400_000).toISOString();
      const pid = Number(db.prepare(`INSERT INTO products (user_id, category_id, name, emoji, portions, selling_price, total_bahan, total_biaya,
          hpp_total, hpp_per_portion, profit_per_portion, margin_percent, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(uid, catId(m.cat), m.name, m.emoji, m.portions, m.price, calc.total_bahan, calc.total_biaya, calc.hpp_total,
          calc.hpp_per_portion, calc.profit_per_portion, calc.margin_percent, createdAt, createdAt).lastInsertRowid);
      const insCost = db.prepare('INSERT INTO product_costs (product_id, kind, name, emoji, amount, sort_order) VALUES (?,?,?,?,?,?)');
      m.items.forEach(([kind, label, amount], i) => {
        const [emoji, ...rest] = label.split(' ');
        insCost.run(pid, kind, rest.join(' '), emoji, amount, i);
      });
      db.prepare('INSERT INTO hpp_history (product_id, hpp_per_portion, selling_price, margin_percent, created_at) VALUES (?,?,?,?,?)')
        .run(pid, calc.hpp_per_portion, m.price, calc.margin_percent, createdAt);

      const insSale = db.prepare('INSERT INTO sales (user_id, product_id, quantity, unit_price, unit_hpp, sold_at) VALUES (?,?,?,?,?,?)');
      months.forEach((mo, idx) => {
        const isCurrent = idx === months.length - 1;
        const start = Date.parse(T.monthStartIso(mo.key, tz));
        const end = isCurrent ? nowMs : Date.parse(T.monthStartIso(T.nextMonthKey(mo.key), tz)) - 1;
        const target = Math.max(1, Math.round(m.base * scale * monthScale[idx]));
        let left = target;
        while (left > 0) {
          const qty = Math.min(left, 1 + Math.floor(rand() * 4));
          const when = start + rand() * (end - start);
          insSale.run(uid, pid, qty, m.price, calc.hpp_per_portion, new Date(Math.min(when, nowMs - 1000)).toISOString());
          left -= qty;
        }
      });
      // beberapa penjualan hari ini
      const todayQty = 1 + Math.floor(rand() * 4);
      const whenToday = Math.max(todayStart + 60_000, nowMs - Math.floor(rand() * 90) * 60_000);
      insSale.run(uid, pid, todayQty, m.price, calc.hpp_per_portion, new Date(Math.min(whenToday, nowMs - 1000)).toISOString());
    }

    const ins = db.prepare('INSERT INTO notifications (user_id, type, icon, color, title, body, is_read, created_at) VALUES (?,?,?,?,?,?,?,?)');
    const ago = (min) => new Date(nowMs - min * 60_000).toISOString();
    ins.run(uid, 'success', '📊', 'green', 'Laporan Mingguan Siap', 'Laporan keuntungan minggu ini sudah tersedia di menu Laporan.', 0, ago(120));
    ins.run(uid, 'tips', '💡', 'yellow', 'Tips Bisnis Hari Ini', 'Cek margin produk minuman. Margin 60% ke atas biasanya aman untuk minuman.', 0, ago(30));
    ins.run(uid, 'info', '👋', 'orange', 'Selamat Datang di WarungKu HPP', 'Mulai dengan menghitung HPP produk di menu Hitung HPP.', 1, ago(2880));
  });
}

async function main() {
  if (config.isProd && !process.argv.includes('--force')) {
    console.error('Menolak mengisi data contoh di production. Tambahkan --force bila memang disengaja.');
    process.exit(1);
  }
  const db = openDb(config.dbPath);
  await bootstrap(db, config);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get('siti@warung.com')) {
    console.log('Data contoh sudah ada. Tidak ada yang diubah.');
    return;
  }
  await seedUser(db, { name: 'Siti Rahmawati', email: 'siti@warung.com', password: 'Siti12345', phone: '0812-3456-7890',
    address: 'Jl. Merdeka No. 45, Batam', storeName: 'Warung Siti', menu: MENU_SITI, scale: 1 });
  await seedUser(db, { name: 'Budi Santoso', email: 'budi@warung.com', password: 'Budi12345', phone: '0821-1111-2222',
    address: 'Jl. Raja Ali Haji No. 8, Batam', storeName: 'Kedai Budi', menu: MENU_BUDI, scale: 0.8 });
  console.log('Data contoh dibuat:');
  console.log('  User  : siti@warung.com / Siti12345   (Warung Siti, 4 produk)');
  console.log('  User  : budi@warung.com / Budi12345   (Kedai Budi, 2 produk)');
}

main().catch((e) => { console.error(e); process.exit(1); });
