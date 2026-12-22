'use strict';
const router = require('express').Router();
const admin = require('../controllers/adminController');
const categories = require('../controllers/categoryController');
const products = require('../controllers/productController');
const notifications = require('../controllers/notificationController');
const { optionalAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

router.use(optionalAuth, requireRole('admin'));

router.get('/stats', admin.stats);
router.get('/overview', admin.overview);
router.get('/dashboard', admin.dashboardOverview);
router.get('/users', admin.listUsers);
router.get('/users/:id', admin.getUser);
router.post('/users', admin.createUser);
router.put('/users/:id', admin.updateUser);
router.delete('/users/:id', admin.deleteUser);
router.post('/users/:id/reset-password', admin.resetPassword);
router.post('/categories', categories.create);
router.delete('/categories/:id', categories.remove);
router.post('/notifications/broadcast', notifications.broadcast);
router.get('/products', products.adminList);
router.get('/audit-logs', admin.auditLogs);
router.put('/app-settings', admin.updateAppSettings);

module.exports = router;
