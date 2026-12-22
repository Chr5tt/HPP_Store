'use strict';
const { Product, Notification } = require('../models');
const { salesTotals } = require('../lib/stats');
const { buildOverview, userActivity } = require('../lib/dashboardData');

async function summary(req, res) {
  const [products, totals, unread] = await Promise.all([
    Product.count({ where: { user_id: req.user.id, deleted_at: null } }),
    salesTotals({ user_id: req.user.id }),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);
  res.json({ data: { products_count: products, total_sales: totals.units, unread_notifications: unread, total_revenue: totals.revenue } });
}

/** Dashboard pengguna: ?range=7d|30d|3m|1y&tz=menit-dari-UTC */
async function overview(req, res) {
  const tz = Math.min(840, Math.max(-720, parseInt(req.query.tz, 10) || 0));
  const [data, activity, unread] = await Promise.all([
    buildOverview({ userId: req.user.id, range: String(req.query.range || '7d'), tz }),
    userActivity(req.user.id),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);
  res.json({ data: { ...data, activity, unread } });
}

module.exports = { summary, overview };
