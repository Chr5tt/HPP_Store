'use strict';
const router = require('express').Router();

router.use(require('./eventRoutes'));                       // /events (SSE real-time)
router.use(require('./publicRoutes'));                       // /health, /public/config
router.use('/auth', require('./authRoutes'));
router.use(require('./profileRoutes'));                      // /profile, /store, /settings
router.use('/categories', require('./categoryRoutes'));
router.use(require('./productRoutes'));                      // /products, /hpp/calculate
router.use(require('./saleRoutes'));                         // /products/:id/sales, /sales
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/reports', require('./reportRoutes'));
router.use('/notifications', require('./notificationRoutes'));
router.use('/admin', require('./adminRoutes'));

module.exports = router;
