'use strict';
const { Product, Notification } = require('../models');
const { salesTotals } = require('../lib/stats');

async function summary(req, res) {
  const [products, totals, unread] = await Promise.all([
    Product.count({ where: { user_id: req.user.id, deleted_at: null } }),
    salesTotals({ user_id: req.user.id }),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);
  res.json({ data: { products_count: products, total_sales: totals.units, unread_notifications: unread, total_revenue: totals.revenue } });
}

module.exports = { summary };
