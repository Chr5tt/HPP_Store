'use strict';
const { User, Notification, UserSetting } = require('../models');
const { emitUser } = require('./realtime');

/**
 * Kirim notifikasi ke semua admin aktif. Baris pertama body tampil di daftar notifikasi,
 * rincian lengkap terlihat saat notifikasi dibuka. Kegagalan tidak menggagalkan aksi utama
 * kecuali dipanggil di dalam transaksi.
 */
async function notifyAdmins({ type, icon, color = 'orange', title, body }, { transaction, excludeId, pref } = {}) {
  const run = async () => {
    const admins = await User.findAll({ where: { role: 'admin', status: 'active' }, attributes: ['id'], transaction });
    let ids = admins.map((a) => a.id).filter((id) => id !== excludeId);
    // Admin yang mematikan jenis notifikasi ini di Pengaturan > Preferensi tidak ikut menerima.
    if (pref && ids.length) {
      const off = new Set((await UserSetting.findAll({ where: { user_id: ids, [pref]: false }, attributes: ['user_id'], transaction })).map((s) => s.user_id));
      ids = ids.filter((id) => !off.has(id));
    }
    if (!ids.length) return;
    await Notification.bulkCreate(ids.map((id) => ({ user_id: id, type, icon, color, title: String(title).slice(0, 191), body, is_read: false })), { transaction });
    ids.forEach((id) => emitUser(id, 'notifications'));
  };
  if (transaction) return run();
  try { await run(); } catch (err) { console.error('[notify] Gagal membuat notifikasi admin:', err.message); }
}

const PREF_DEFAULT = { notif_orders: true, notif_hpp: true, notif_weekly: false, notif_promo: false };

/** Apakah pengguna mengaktifkan jenis notifikasi ini di Pengaturan > Preferensi? Tanpa data pengaturan dipakai nilai bawaan. */
async function wantsNotif(userId, key, transaction) {
  const s = await UserSetting.findByPk(userId, { transaction });
  return s ? Boolean(s[key]) : PREF_DEFAULT[key];
}

/** Kirim notifikasi ke satu pengguna bila ia mengaktifkan preferensi `key`. Gagal membuat notifikasi tidak menggagalkan aksi utama. */
async function notifyUser(userId, key, { type, icon, color = 'blue', title, body }) {
  try {
    if (!(await wantsNotif(userId, key))) return false;
    await Notification.create({ user_id: userId, type, icon, color, title: String(title).slice(0, 191), body, is_read: false });
    emitUser(userId, 'notifications');
    return true;
  } catch (err) {
    console.error('[notify] Gagal membuat notifikasi pengguna:', err.message);
    return false;
  }
}

module.exports = { notifyAdmins, notifyUser, wantsNotif };
