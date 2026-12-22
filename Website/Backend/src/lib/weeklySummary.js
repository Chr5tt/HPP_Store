'use strict';
const { Op } = require('sequelize');
const { Sale, Product, User, UserSetting, Notification, AppSetting } = require('../models');

const TZ = process.env.APP_TZ || 'Asia/Jakarta';
const SEND_HOUR = 7; // Senin pukul 07.00 waktu setempat
const WEEKDAY = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function parts(date, tz = TZ) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second, wd: WEEKDAY[p.weekday] };
}
const offsetMs = (date, tz = TZ) => { const p = parts(date, tz); return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(date.getTime() / 1000) * 1000; };
/** Awal hari (00.00) di zona waktu setempat dalam bentuk instan UTC. */
function localMidnight(y, m, d, tz = TZ) {
  const base = new Date(Date.UTC(y, m - 1, d));
  const guess = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate());
  return new Date(guess - offsetMs(new Date(guess), tz));
}

/** Batas minggu: Senin minggu ini dan Senin minggu lalu (setempat). */
function weekBounds(now = new Date()) {
  const n = parts(now);
  const thisMonday = localMidnight(n.y, n.m, n.d - n.wd);
  const lastMonday = localMidnight(n.y, n.m, n.d - n.wd - 7);
  const key = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(thisMonday.getTime() + 12 * 3600_000));
  return { n, thisMonday, lastMonday, key };
}

const rp = (v) => `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(v))}`;
const dm = (d) => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, day: 'numeric', month: 'short' }).format(d);

/** Buat notifikasi rekap minggu lalu untuk pengguna yang mengaktifkan "Ringkasan mingguan". Dijalankan maksimal sekali per minggu. */
async function sendWeeklySummaries(now = new Date()) {
  const { n, thisMonday, lastMonday, key } = weekBounds(now);
  if (n.wd === 0 && n.h < SEND_HOUR) return 0; // belum waktunya
  const [flag] = await AppSetting.findOrCreate({ where: { key: 'weekly_summary_week' }, defaults: { value: '' } });
  if (flag.value === key) return 0;
  await flag.update({ value: key }); // tandai dulu agar dua proses tidak mengirim ganda

  const optedIn = (await UserSetting.findAll({ where: { notif_weekly: true }, attributes: ['user_id'] })).map((s) => s.user_id);
  if (!optedIn.length) return 0;
  const users = await User.findAll({ where: { id: optedIn, role: 'user', status: 'active' }, attributes: ['id'] });
  const periode = `${dm(lastMonday)} - ${dm(new Date(thisMonday.getTime() - 1))}`;
  let sent = 0;
  for (const u of users) {
    const sales = await Sale.findAll({ where: { user_id: u.id, sold_at: { [Op.gte]: lastMonday, [Op.lt]: thisMonday } }, include: [{ model: Product, as: 'product', attributes: ['name'] }] });
    if (!sales.length) continue;
    let revenue = 0; let profit = 0; let units = 0; const byProduct = new Map();
    for (const s of sales) {
      revenue += s.quantity * s.unit_price; profit += s.quantity * (s.unit_price - s.unit_hpp); units += s.quantity;
      const name = s.product?.name || '(produk dihapus)';
      byProduct.set(name, (byProduct.get(name) || 0) + s.quantity);
    }
    const [top, topQty] = [...byProduct.entries()].sort((a, b) => b[1] - a[1])[0];
    const margin = revenue ? Math.round((profit / revenue) * 1000) / 10 : 0;
    await Notification.create({
      user_id: u.id, type: 'weekly_summary', icon: 'chart', color: 'blue', title: `Ringkasan minggu lalu (${periode})`, is_read: false,
      body: `Omzet: ${rp(revenue)}\nLaba: ${rp(profit)} (margin ${String(margin).replace('.', ',')}%)\nUnit terjual: ${new Intl.NumberFormat('id-ID').format(units)} porsi dari ${sales.length} transaksi\nProduk terlaris: ${top} (${new Intl.NumberFormat('id-ID').format(topQty)} porsi)`,
    });
    sent += 1;
  }
  console.log(`[weekly] Ringkasan mingguan ${key}: ${sent} notifikasi terkirim.`);
  return sent;
}

/** Cek setiap jam; pengiriman hanya terjadi sekali per minggu (Senin 07.00 atau segera setelah server menyala). */
function startWeeklySummary() {
  const run = () => sendWeeklySummaries().catch((err) => console.error('[weekly] Gagal:', err.message));
  setTimeout(run, 10_000).unref();
  setInterval(run, 3600_000).unref();
}

module.exports = { startWeeklySummary, sendWeeklySummaries, weekBounds };
